from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Query, Request
from sqlalchemy import select, update

from app.api.dependencies import AdminDep
from app.api.routes.account import AccountDep, DatabaseDep, ProblemId
from app.core.exceptions import ProblemNotFoundError
from app.models.account import ProblemReport
from app.models.problem import Problem
from app.schemas.account import ReportCreate, ReportRead
from app.services.account_service import insert_for_session, reserve_request, validate_origin

router = APIRouter(tags=["moderation"])


@router.post("/problems/{problem_id}/reports", status_code=204)
def file_report(
    problem_id: ProblemId, payload: ReportCreate, request: Request, account: AccountDep, db: DatabaseDep
) -> None:
    validate_origin(request)
    reserve_request(db, f"reports:{account.id}", limit=10, seconds=86400)
    if db.get(Problem, problem_id) is None:
        raise ProblemNotFoundError(problem_id)
    db.execute(insert_for_session(db, ProblemReport).values(
        account_id=account.id, problem_id=problem_id, reason=payload.reason, details=payload.details
    ).on_conflict_do_nothing())
    db.commit()


@router.get("/moderation/reports", response_model=list[ReportRead])
def list_reports(
    _admin: AdminDep, db: DatabaseDep, limit: Annotated[int, Query(ge=1, le=100)] = 40
):
    return db.scalars(
        select(ProblemReport).where(ProblemReport.reviewed_at.is_(None))
        .order_by(ProblemReport.created_at, ProblemReport.id).limit(limit)
    ).all()


@router.post("/moderation/reports/{report_id}/review", status_code=204)
def mark_reviewed(
    report_id: Annotated[int, Path(ge=1, le=2_147_483_647)], _admin: AdminDep, db: DatabaseDep
) -> None:
    row_id = db.scalar(update(ProblemReport).where(ProblemReport.id == report_id)
                      .values(reviewed_at=datetime.now(timezone.utc)).returning(ProblemReport.id))
    if row_id is None:
        raise HTTPException(404, "Report not found.")
    db.commit()

