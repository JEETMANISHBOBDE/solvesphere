from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Path, Request, Response
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import ProblemNotFoundError
from app.models.account import Account, AccountSubmission, SavedProblem, SavedTool
from app.models.problem import Problem
from app.schemas.account import (
    AccountRead,
    Credentials,
    EmailAction,
    EmailAddress,
    EmailStatus,
    LibraryRead,
    RegisterAccount,
    ResolveSubmission,
    VerificationPending,
)
from app.schemas.problem import ProblemRead
from app.services.account_email_service import (
    EmailPurpose,
    complete_email_action,
    deliver_account_email,
    prepare_account_email,
    send_requested_email,
)
from app.services.account_service import (
    SESSION_DURATION,
    SESSION_NAME,
    authenticate,
    client_address,
    create_account,
    end_session,
    get_signed_in_account,
    insert_for_session,
    issue_session,
    reserve_request,
    validate_origin,
)
from app.services.catalog import TOOL_BY_SLUG

router = APIRouter(prefix="/account", tags=["account"])
DatabaseDep = Annotated[Session, Depends(get_db)]
ProblemId = Annotated[int, Path(ge=1, le=2_147_483_647)]
ToolSlug = Annotated[str, Path(min_length=1, max_length=64)]


def require_account(db: DatabaseDep, request: Request) -> Account:
    return get_signed_in_account(db, request)


AccountDep = Annotated[Account, Depends(require_account)]


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_NAME, token, max_age=int(SESSION_DURATION.total_seconds()),
        httponly=True, secure=get_settings().secure_session_cookie,
        samesite="lax", path="/api",
    )


@router.post("/register", response_model=AccountRead | VerificationPending, status_code=201)
def register(payload: RegisterAccount, request: Request, response: Response,
             db: DatabaseDep, tasks: BackgroundTasks) -> Account | VerificationPending:
    validate_origin(request)
    reserve_request(db, f"register:{client_address(request)}", limit=12, seconds=3600)
    account = create_account(db, payload)
    settings = get_settings()
    if settings.email_available:
        tasks.add_task(deliver_account_email, prepare_account_email(db, account, "verify_email"))
    if settings.auth_require_verified_email:
        db.commit()
        return VerificationPending(email=account.email)
    set_session_cookie(response, issue_session(db, account, request.cookies.get(SESSION_NAME)))
    return account


@router.post("/login", response_model=AccountRead | VerificationPending)
def log_in(payload: Credentials, request: Request, response: Response,
           db: DatabaseDep) -> Account | VerificationPending:
    validate_origin(request)
    ip = client_address(request)
    reserve_request(db, f"login-ip:{ip}", limit=30, seconds=900)
    reserve_request(db, f"login-account:{payload.email}:{ip}", limit=8, seconds=900)
    account = authenticate(db, payload)
    if get_settings().auth_require_verified_email and not account.email_verified:
        return VerificationPending(email=account.email)
    set_session_cookie(response, issue_session(db, account, request.cookies.get(SESSION_NAME)))
    return account


@router.get("/email/status", response_model=EmailStatus)
def email_status() -> EmailStatus:
    settings = get_settings()
    return EmailStatus(
        available=settings.email_available,
        verification_required=settings.auth_require_verified_email,
    )


def request_email(request: Request, db: Session, tasks: BackgroundTasks,
                  email: str, purpose: EmailPurpose) -> None:
    validate_origin(request)
    if not get_settings().email_available:
        raise HTTPException(503, "Account email is unavailable on this server.")
    reserve_request(db, f"email:{purpose}:ip:{client_address(request)}", limit=20, seconds=3600)
    reserve_request(db, f"email:{purpose}:address:{email}", limit=4, seconds=3600)
    tasks.add_task(send_requested_email, email, purpose)


@router.post("/email/verification-requests", status_code=202)
def request_verification(payload: EmailAddress, request: Request,
                         db: DatabaseDep, tasks: BackgroundTasks) -> dict[str, bool]:
    request_email(request, db, tasks, payload.email, "verify_email")
    return {"accepted": True}


@router.post("/email/password-reset-requests", status_code=202)
def request_password_reset(payload: EmailAddress, request: Request,
                           db: DatabaseDep, tasks: BackgroundTasks) -> dict[str, bool]:
    request_email(request, db, tasks, payload.email, "reset_password")
    return {"accepted": True}


def finish_email_action(payload: EmailAction, request: Request, db: Session,
                        purpose: EmailPurpose) -> None:
    validate_origin(request)
    reserve_request(db, f"email-complete:{purpose}:ip:{client_address(request)}", limit=25, seconds=900)
    reserve_request(db, f"email-complete:{purpose}:token:{payload.token}", limit=8, seconds=900)
    complete_email_action(db, payload.token, payload.password.get_secret_value(), purpose)


@router.post("/email/verify", status_code=204)
def verify_email(payload: EmailAction, request: Request, db: DatabaseDep) -> None:
    finish_email_action(payload, request, db, "verify_email")


@router.post("/email/reset-password", status_code=204)
def reset_password(payload: EmailAction, request: Request, db: DatabaseDep) -> None:
    finish_email_action(payload, request, db, "reset_password")


@router.post("/logout", status_code=204)
def log_out(request: Request, response: Response, db: DatabaseDep) -> None:
    validate_origin(request)
    end_session(db, request.cookies.get(SESSION_NAME))
    response.delete_cookie(SESSION_NAME, path="/api", httponly=True,
                           secure=get_settings().secure_session_cookie, samesite="lax")


@router.get("/me", response_model=AccountRead)
def account_profile(account: AccountDep) -> Account:
    return account


@router.get("/library", response_model=LibraryRead)
def get_library(account: AccountDep, db: DatabaseDep) -> LibraryRead:
    problems = db.scalars(
        select(Problem)
        .join(SavedProblem, SavedProblem.problem_id == Problem.id)
        .where(SavedProblem.account_id == account.id)
        .order_by(SavedProblem.created_at.desc(), Problem.id.desc())
    ).all()
    tools = db.scalars(
        select(SavedTool.tool_slug).where(SavedTool.account_id == account.id)
        .order_by(SavedTool.created_at.desc(), SavedTool.tool_slug)
    ).all()
    submissions = db.scalars(
        select(Problem).join(AccountSubmission, AccountSubmission.problem_id == Problem.id)
        .where(AccountSubmission.account_id == account.id)
        .order_by(Problem.created_at.desc(), Problem.id.desc())
    ).all()
    return LibraryRead(
        problems=[ProblemRead.model_validate(problem) for problem in problems],
        tools=list(tools),
        submissions=[ProblemRead.model_validate(problem) for problem in submissions],
    )


@router.patch("/submissions/{problem_id}/status", response_model=ProblemRead)
def resolve_submission(problem_id: ProblemId, payload: ResolveSubmission, request: Request,
                       account: AccountDep, db: DatabaseDep) -> ProblemRead:
    validate_origin(request)
    owned = select(AccountSubmission.problem_id).where(AccountSubmission.account_id == account.id)
    problem = db.scalar(
        update(Problem).where(Problem.id == problem_id, Problem.id.in_(owned))
        .values(status=payload.status).returning(Problem)
    )
    if problem is None:
        raise ProblemNotFoundError(problem_id)
    db.commit()
    return ProblemRead.model_validate(problem)


@router.put("/library/problems/{problem_id}", status_code=204)
def save_problem(problem_id: ProblemId, request: Request, account: AccountDep, db: DatabaseDep) -> None:
    validate_origin(request)
    if db.get(Problem, problem_id) is None:
        raise ProblemNotFoundError(problem_id)
    db.execute(insert_for_session(db, SavedProblem).values(
        account_id=account.id, problem_id=problem_id
    ).on_conflict_do_nothing())
    db.commit()


@router.delete("/library/problems/{problem_id}", status_code=204)
def unsave_problem(problem_id: ProblemId, request: Request, account: AccountDep, db: DatabaseDep) -> None:
    validate_origin(request)
    db.execute(delete(SavedProblem).where(
        SavedProblem.account_id == account.id, SavedProblem.problem_id == problem_id
    ))
    db.commit()


@router.put("/library/tools/{slug}", status_code=204)
def save_tool(slug: ToolSlug, request: Request, account: AccountDep, db: DatabaseDep) -> None:
    validate_origin(request)
    if slug not in TOOL_BY_SLUG:
        raise HTTPException(404, "This tool is not in the directory.")
    db.execute(insert_for_session(db, SavedTool).values(
        account_id=account.id, tool_slug=slug
    ).on_conflict_do_nothing())
    db.commit()


@router.delete("/library/tools/{slug}", status_code=204)
def unsave_tool(slug: ToolSlug, request: Request, account: AccountDep, db: DatabaseDep) -> None:
    validate_origin(request)
    db.execute(delete(SavedTool).where(SavedTool.account_id == account.id, SavedTool.tool_slug == slug))
    db.commit()

