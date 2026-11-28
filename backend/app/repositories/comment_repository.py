from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.community import CommentHelpfulVote, ProblemComment


class CommentRepository:
    """Persistence for comments, replies and helpful marks."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create(
        self,
        *,
        problem_id: int,
        participant_id: str,
        body: str,
        parent_id: int | None = None,
        author_name: str | None = None,
    ) -> ProblemComment:
        comment = ProblemComment(
            problem_id=problem_id,
            participant_id=participant_id,
            body=body,
            parent_id=parent_id,
            author_name=author_name,
        )
        try:
            self._session.add(comment)
            self._session.commit()
            self._session.refresh(comment)
        except SQLAlchemyError:
            self._session.rollback()
            raise
        return comment

    def list_for_problem(self, problem_id: int) -> list[ProblemComment]:
        statement = (
            select(ProblemComment)
            .where(ProblemComment.problem_id == problem_id)
            .order_by(ProblemComment.created_at.asc(), ProblemComment.id.asc())
        )
        return list(self._session.scalars(statement).all())

    def get(self, comment_id: int) -> ProblemComment | None:
        return self._session.get(ProblemComment, comment_id)

    def helpful_counts(self, problem_id: int) -> dict[int, int]:
        rows = self._session.execute(
            select(CommentHelpfulVote.comment_id, func.count())
            .join(ProblemComment, CommentHelpfulVote.comment_id == ProblemComment.id)
            .where(ProblemComment.problem_id == problem_id)
            .group_by(CommentHelpfulVote.comment_id)
        ).all()
        return {int(comment_id): int(count) for comment_id, count in rows}

    def helped_comment_ids(self, problem_id: int, participant_id: str) -> set[int]:
        rows = self._session.scalars(
            select(CommentHelpfulVote.comment_id)
            .join(ProblemComment, CommentHelpfulVote.comment_id == ProblemComment.id)
            .where(
                ProblemComment.problem_id == problem_id,
                CommentHelpfulVote.participant_id == participant_id,
            )
        ).all()
        return {int(comment_id) for comment_id in rows}

    def count_helpful(self, comment_id: int) -> int:
        return int(
            self._session.scalar(
                select(func.count())
                .select_from(CommentHelpfulVote)
                .where(CommentHelpfulVote.comment_id == comment_id)
            )
            or 0
        )

    def add_helpful(self, comment_id: int, participant_id: str) -> None:
        mark = CommentHelpfulVote(
            comment_id=comment_id, participant_id=participant_id
        )
        try:
            self._session.add(mark)
            self._session.commit()
        except IntegrityError:
            # Already marked helpful; keep the endpoint idempotent.
            self._session.rollback()
        except SQLAlchemyError:
            self._session.rollback()
            raise

    def remove_helpful(self, comment_id: int, participant_id: str) -> None:
        try:
            self._session.execute(
                delete(CommentHelpfulVote).where(
                    CommentHelpfulVote.comment_id == comment_id,
                    CommentHelpfulVote.participant_id == participant_id,
                )
            )
            self._session.commit()
        except SQLAlchemyError:
            self._session.rollback()
            raise
