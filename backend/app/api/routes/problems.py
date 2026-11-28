from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Query, Request, status as http_status

from app.api.dependencies import (
    AdminDep,
    CommentServiceDep,
    OptionalParticipantDep,
    ParticipantDep,
    ProblemServiceDep,
    VoteServiceDep,
)
from app.api.routes.account import DatabaseDep
from app.models.enums import (
    ProblemCategory,
    ProblemFrequency,
    ProblemSeverity,
    ProblemSort,
    ProblemStatus,
)
from app.schemas.community import (
    CommentCreate,
    CommentRead,
    ProblemStats,
    StatusUpdate,
    VoteResponse,
)
from app.schemas.problem import (
    ErrorResponse,
    ProblemCreate,
    ProblemListResponse,
    ProblemRead,
    ProblemSummary,
)

from app.services.account_service import find_signed_in_account, validate_origin

router = APIRouter(prefix="/problems", tags=["problems"])


@router.post(
    "",
    response_model=ProblemRead,
    status_code=http_status.HTTP_201_CREATED,
    summary="Submit a problem",
    description="Validate and persist a new problem, returning the stored record.",
    responses={
        422: {"description": "Payload failed validation."},
        503: {"model": ErrorResponse, "description": "Database unavailable."},
    },
)
def submit_problem(
    payload: ProblemCreate, service: ProblemServiceDep, request: Request, db: DatabaseDep
) -> ProblemRead:
    account = find_signed_in_account(db, request)
    if account:
        validate_origin(request)
    problem = service.submit(payload, account.id if account else None)
    return ProblemRead.model_validate(problem)


@router.get(
    "",
    response_model=ProblemListResponse,
    summary="List, search and filter problems",
    description=(
        "Search titles and descriptions, filter by category, and sort by date or severity. "
        "Totals include matching problems and all submitted problems. Community filters, "
        "sort orders and counts are retained for existing clients."
    ),
    responses={503: {"model": ErrorResponse, "description": "Database unavailable."}},
)
def list_problems(
    service: ProblemServiceDep,
    participant: OptionalParticipantDep,
    search: Annotated[
        str | None,
        Query(min_length=1, max_length=120, description="Keywords to match in any order."),
    ] = None,
    q: Annotated[
        str | None,
        Query(min_length=1, max_length=120, description="Legacy substring search."),
    ] = None,
    category: ProblemCategory | None = None,
    severity: ProblemSeverity | None = None,
    frequency: ProblemFrequency | None = None,
    status: ProblemStatus | None = None,
    solved: bool | None = Query(
        default=None, description="True: solved only. False: unsolved only."
    ),
    sort: ProblemSort = ProblemSort.NEWEST,
    page: Annotated[int | None, Query(ge=1, le=2_147_483_647)] = None,
    skip: Annotated[
        int | None, Query(ge=0, le=2_147_483_647, description="Legacy row offset.")
    ] = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 12,
) -> ProblemListResponse:
    if page is not None and skip is not None:
        raise HTTPException(422, "Use either page or skip for pagination.")

    offset = (page - 1) * limit if page is not None else (skip or 0)
    keywords = search.split() if search is not None else ([q] if q else [])
    items, total, total_submitted = service.search(
        keywords=keywords,
        category=category,
        severity=severity,
        frequency=frequency,
        status=status,
        solved=solved,
        sort=sort,
        skip=offset,
        limit=limit,
        participant_id=participant,
    )
    return ProblemListResponse(
        items=items,
        total=total,
        total_submitted=total_submitted,
        page=offset // limit + 1,
        skip=offset,
        limit=limit,
        total_pages=(total + limit - 1) // limit,
    )


@router.get(
    "/{problem_id}",
    response_model=ProblemSummary,
    summary="Get a problem",
    responses={
        404: {"model": ErrorResponse, "description": "Problem not found."},
        503: {"model": ErrorResponse, "description": "Database unavailable."},
    },
)
def get_problem(
    problem_id: Annotated[
        int, Path(ge=1, le=2_147_483_647, description="Problem id.")
    ],
    service: ProblemServiceDep,
    participant: OptionalParticipantDep,
) -> ProblemSummary:
    return service.detail(problem_id, participant)


@router.get(
    "/{problem_id}/stats",
    response_model=ProblemStats,
    summary="Get problem statistics",
    responses={404: {"model": ErrorResponse, "description": "Problem not found."}},
)
def get_problem_stats(
    problem_id: Annotated[int, Path(ge=1)],
    service: ProblemServiceDep,
) -> ProblemStats:
    return service.stats(problem_id)


@router.patch(
    "/{problem_id}/status",
    response_model=ProblemRead,
    summary="Update problem status (admin only)",
    description=(
        "Requires the X-Admin-Key header. Anonymous participants can never "
        "change a problem's status."
    ),
    responses={
        403: {"model": ErrorResponse, "description": "Missing or invalid admin key."},
        404: {"model": ErrorResponse, "description": "Problem not found."},
    },
)
def update_problem_status(
    problem_id: Annotated[int, Path(ge=1)],
    payload: StatusUpdate,
    service: ProblemServiceDep,
    _admin: AdminDep,
) -> ProblemRead:
    problem = service.update_status(problem_id, payload.status)
    return ProblemRead.model_validate(problem)


@router.post(
    "/{problem_id}/vote",
    response_model=VoteResponse,
    summary="Upvote a problem",
    description="Idempotent: a participant can only vote once per problem.",
    responses={404: {"model": ErrorResponse, "description": "Problem not found."}},
)
def upvote_problem(
    problem_id: Annotated[int, Path(ge=1)],
    service: VoteServiceDep,
    participant: ParticipantDep,
) -> VoteResponse:
    return service.set_upvote(problem_id, participant, upvoted=True)


@router.delete(
    "/{problem_id}/vote",
    response_model=VoteResponse,
    summary="Remove an upvote",
    responses={404: {"model": ErrorResponse, "description": "Problem not found."}},
)
def remove_problem_vote(
    problem_id: Annotated[int, Path(ge=1)],
    service: VoteServiceDep,
    participant: ParticipantDep,
) -> VoteResponse:
    return service.set_upvote(problem_id, participant, upvoted=False)


@router.get(
    "/{problem_id}/comments",
    response_model=list[CommentRead],
    summary="List comments and replies",
    description="Top-level comments in chronological order, with one level of replies.",
    responses={404: {"model": ErrorResponse, "description": "Problem not found."}},
)
def list_problem_comments(
    problem_id: Annotated[int, Path(ge=1)],
    service: CommentServiceDep,
    participant: OptionalParticipantDep,
) -> list[CommentRead]:
    return service.list_for_problem(problem_id, participant)


@router.post(
    "/{problem_id}/comments",
    response_model=CommentRead,
    status_code=http_status.HTTP_201_CREATED,
    summary="Add a comment or reply",
    description="Guest contribution. Replies are limited to one level.",
    responses={
        404: {"model": ErrorResponse, "description": "Problem or parent not found."},
        422: {"description": "Invalid comment or nesting depth."},
    },
)
def create_problem_comment(
    problem_id: Annotated[int, Path(ge=1)],
    payload: CommentCreate,
    service: CommentServiceDep,
    participant: ParticipantDep,
) -> CommentRead:
    return service.create(problem_id, participant, payload)
