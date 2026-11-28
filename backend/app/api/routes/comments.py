from typing import Annotated

from fastapi import APIRouter, Path

from app.api.dependencies import CommentServiceDep, ParticipantDep
from app.schemas.community import HelpfulResponse
from app.schemas.problem import ErrorResponse

router = APIRouter(prefix="/comments", tags=["comments"])


@router.post(
    "/{comment_id}/helpful",
    response_model=HelpfulResponse,
    summary="Mark a contribution as helpful",
    description="Idempotent. Authors cannot mark their own contribution as helpful.",
    responses={
        400: {"model": ErrorResponse, "description": "Invalid participant."},
        404: {"model": ErrorResponse, "description": "Comment not found."},
        422: {"model": ErrorResponse, "description": "Own contribution."},
    },
)
def mark_comment_helpful(
    comment_id: Annotated[int, Path(ge=1)],
    service: CommentServiceDep,
    participant: ParticipantDep,
) -> HelpfulResponse:
    return service.set_helpful(comment_id, participant, helpful=True)


@router.delete(
    "/{comment_id}/helpful",
    response_model=HelpfulResponse,
    summary="Remove a helpful mark",
    responses={404: {"model": ErrorResponse, "description": "Comment not found."}},
)
def unmark_comment_helpful(
    comment_id: Annotated[int, Path(ge=1)],
    service: CommentServiceDep,
    participant: ParticipantDep,
) -> HelpfulResponse:
    return service.set_helpful(comment_id, participant, helpful=False)
