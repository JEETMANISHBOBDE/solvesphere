from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.community import ProblemVote


class VoteRepository:
    """Persistence for problem upvotes."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def add(self, problem_id: int, participant_id: str) -> None:
        """Add an upvote. Duplicate votes are ignored (idempotent)."""
        vote = ProblemVote(problem_id=problem_id, participant_id=participant_id)
        try:
            self._session.add(vote)
            self._session.commit()
        except IntegrityError:
            # Unique constraint already satisfied: the participant has voted.
            self._session.rollback()
        except SQLAlchemyError:
            self._session.rollback()
            raise

    def remove(self, problem_id: int, participant_id: str) -> None:
        try:
            self._session.execute(
                delete(ProblemVote).where(
                    ProblemVote.problem_id == problem_id,
                    ProblemVote.participant_id == participant_id,
                )
            )
            self._session.commit()
        except SQLAlchemyError:
            self._session.rollback()
            raise

    def count(self, problem_id: int) -> int:
        return int(
            self._session.scalar(
                select(func.count())
                .select_from(ProblemVote)
                .where(ProblemVote.problem_id == problem_id)
            )
            or 0
        )

    def has_voted(self, problem_id: int, participant_id: str) -> bool:
        return bool(
            self._session.scalar(
                select(ProblemVote.id).where(
                    ProblemVote.problem_id == problem_id,
                    ProblemVote.participant_id == participant_id,
                )
            )
        )
