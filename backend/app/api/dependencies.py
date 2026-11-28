import re
import secrets
from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.repositories.comment_repository import CommentRepository
from app.repositories.problem_repository import ProblemRepository
from app.repositories.vote_repository import VoteRepository
from app.services.community_service import (
    CommentService,
    ProblemService,
    VoteService,
)

PARTICIPANT_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{7,63}$")


def get_participant(
    x_participant_id: Annotated[str | None, Header(alias="X-Participant-Id")] = None,
) -> str:
    """Validate the guest participant identifier used for votes and comments."""
    if not x_participant_id or not PARTICIPANT_PATTERN.fullmatch(x_participant_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A valid X-Participant-Id header (8-64 letters, digits, - or _) is required.",
        )
    return x_participant_id


def get_optional_participant(
    x_participant_id: Annotated[str | None, Header(alias="X-Participant-Id")] = None,
) -> str | None:
    """Read the participant id when present, so responses can include vote state."""
    if x_participant_id is None:
        return None
    if not PARTICIPANT_PATTERN.fullmatch(x_participant_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A valid X-Participant-Id header (8-64 letters, digits, - or _) is required.",
        )
    return x_participant_id


def require_admin(
    x_admin_key: Annotated[str | None, Header(alias="X-Admin-Key")] = None,
) -> None:
    """Guard problem status changes with a server-side admin key."""
    settings = get_settings()

    if not settings.admin_api_key:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Problem status updates are disabled on this server.",
        )

    if not x_admin_key or not secrets.compare_digest(
        x_admin_key, settings.admin_api_key
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to change a problem's status.",
        )


def get_problem_service(db: Annotated[Session, Depends(get_db)]) -> ProblemService:
    return ProblemService(ProblemRepository(db))


def get_vote_service(db: Annotated[Session, Depends(get_db)]) -> VoteService:
    return VoteService(ProblemRepository(db), VoteRepository(db))


def get_comment_service(db: Annotated[Session, Depends(get_db)]) -> CommentService:
    return CommentService(ProblemRepository(db), CommentRepository(db))


ParticipantDep = Annotated[str, Depends(get_participant)]
OptionalParticipantDep = Annotated[str | None, Depends(get_optional_participant)]
AdminDep = Annotated[None, Depends(require_admin)]
ProblemServiceDep = Annotated[ProblemService, Depends(get_problem_service)]
VoteServiceDep = Annotated[VoteService, Depends(get_vote_service)]
CommentServiceDep = Annotated[CommentService, Depends(get_comment_service)]
