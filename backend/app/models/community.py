from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ProblemComment(Base):
    """A community comment or one-level reply on a problem."""

    __tablename__ = "problem_comments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    problem_id: Mapped[int] = mapped_column(
        ForeignKey("problems.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    parent_id: Mapped[int | None] = mapped_column(
        ForeignKey("problem_comments.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    participant_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    author_name: Mapped[str | None] = mapped_column(String(60), nullable=True)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        Index("ix_problem_comments_problem_created", "problem_id", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<ProblemComment id={self.id!r} problem_id={self.problem_id!r}>"


class ProblemVote(Base):
    """An upvote for a problem. One row per participant per problem."""

    __tablename__ = "problem_votes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    problem_id: Mapped[int] = mapped_column(
        ForeignKey("problems.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    participant_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        UniqueConstraint(
            "problem_id",
            "participant_id",
            name="uq_problem_votes_problem_participant",
        ),
    )

    def __repr__(self) -> str:
        return f"<ProblemVote problem_id={self.problem_id!r} participant={self.participant_id!r}>"


class CommentHelpfulVote(Base):
    """A 'helpful' mark on a contribution. One row per participant per comment."""

    __tablename__ = "comment_helpful_votes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    comment_id: Mapped[int] = mapped_column(
        ForeignKey("problem_comments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    participant_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
    )

    __table_args__ = (
        UniqueConstraint(
            "comment_id",
            "participant_id",
            name="uq_comment_helpful_comment_participant",
        ),
    )

    def __repr__(self) -> str:
        return f"<CommentHelpfulVote comment_id={self.comment_id!r} participant={self.participant_id!r}>"
