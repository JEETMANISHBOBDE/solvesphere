from dataclasses import dataclass

from sqlalchemy import case, func, literal, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.account import AccountSubmission
from app.models.community import CommentHelpfulVote, ProblemComment, ProblemVote
from app.models.enums import (
    ProblemCategory,
    ProblemFrequency,
    ProblemSeverity,
    ProblemSort,
    ProblemStatus,
)
from app.models.problem import Problem
from app.schemas.problem import ProblemCreate


@dataclass(frozen=True)
class ProblemWithCounts:
    problem: Problem
    upvote_count: int
    comment_count: int
    has_upvoted: bool


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class ProblemRepository:
    """Database access for problems. No business rules live here."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create(self, payload: ProblemCreate, account_id: int | None = None) -> Problem:
        problem = Problem(**payload.model_dump())
        try:
            self._session.add(problem)
            if account_id is not None:
                self._session.flush()
                self._session.add(AccountSubmission(problem_id=problem.id, account_id=account_id))
            self._session.commit()
            self._session.refresh(problem)
        except SQLAlchemyError:
            self._session.rollback()
            raise
        return problem

    def list_with_counts(
        self,
        *,
        keywords: list[str],
        category: ProblemCategory | None = None,
        severity: ProblemSeverity | None = None,
        frequency: ProblemFrequency | None = None,
        status: ProblemStatus | None = None,
        solved: bool | None = None,
        sort: ProblemSort = ProblemSort.NEWEST,
        skip: int = 0,
        limit: int = 12,
        participant_id: str | None = None,
    ) -> tuple[list[ProblemWithCounts], int, int]:
        conditions = self._conditions(
            keywords=keywords,
            category=category,
            severity=severity,
            frequency=frequency,
            status=status,
            solved=solved,
        )

        count = select(func.count()).select_from(Problem)
        total = self._session.scalar(count.where(*conditions)) or 0
        total_submitted = (self._session.scalar(count) or 0) if conditions else total
        if skip >= total:
            return [], total, total_submitted

        upvotes, comments, voted = self._count_columns(participant_id)
        newest = (Problem.created_at.desc(), Problem.id.desc())

        if sort == ProblemSort.POPULAR:
            order = (upvotes.desc(), *newest)
        elif sort == ProblemSort.DISCUSSED:
            order = (comments.desc(), *newest)
        elif sort == ProblemSort.OLDEST:
            order = (Problem.created_at.asc(), Problem.id.asc())
        elif sort == ProblemSort.SEVERITY:
            impact = case(
                {
                    ProblemSeverity.SEVERE.value: 4,
                    ProblemSeverity.HIGH.value: 3,
                    ProblemSeverity.MODERATE.value: 2,
                    ProblemSeverity.LOW.value: 1,
                },
                value=Problem.severity,
                else_=0,
            )
            order = (impact.desc(), *newest)
        else:
            order = newest

        statement = (
            select(
                Problem,
                upvotes.label("upvote_count"),
                comments.label("comment_count"),
                voted.label("has_upvoted"),
            )
            .where(*conditions)
            .order_by(*order)
            .offset(skip)
            .limit(limit)
        )

        rows = self._session.execute(statement).all()
        items = [
            ProblemWithCounts(
                problem=row[0],
                upvote_count=int(row[1] or 0),
                comment_count=int(row[2] or 0),
                has_upvoted=bool(row[3]),
            )
            for row in rows
        ]
        return items, total, total_submitted

    def get_with_counts(
        self, problem_id: int, participant_id: str | None = None
    ) -> ProblemWithCounts | None:
        upvotes, comments, voted = self._count_columns(participant_id)
        statement = (
            select(
                Problem,
                upvotes.label("upvote_count"),
                comments.label("comment_count"),
                voted.label("has_upvoted"),
            )
            .where(Problem.id == problem_id)
        )
        row = self._session.execute(statement).first()
        if row is None:
            return None

        return ProblemWithCounts(
            problem=row[0],
            upvote_count=int(row[1] or 0),
            comment_count=int(row[2] or 0),
            has_upvoted=bool(row[3]),
        )

    def get(self, problem_id: int) -> Problem | None:
        return self._session.get(Problem, problem_id)

    def update_status(self, problem: Problem, status: ProblemStatus) -> Problem:
        problem.status = status
        try:
            self._session.commit()
            self._session.refresh(problem)
        except SQLAlchemyError:
            self._session.rollback()
            raise
        return problem

    def counts(self, problem_id: int) -> tuple[int, int, int]:
        """Return (upvotes, comments, helpful marks) for a problem."""
        upvotes = self._session.scalar(
            select(func.count())
            .select_from(ProblemVote)
            .where(ProblemVote.problem_id == problem_id)
        ) or 0
        comments = self._session.scalar(
            select(func.count())
            .select_from(ProblemComment)
            .where(ProblemComment.problem_id == problem_id)
        ) or 0
        helpful = self._session.scalar(
            select(func.count())
            .select_from(CommentHelpfulVote)
            .join(ProblemComment, CommentHelpfulVote.comment_id == ProblemComment.id)
            .where(ProblemComment.problem_id == problem_id)
        ) or 0
        return int(upvotes), int(comments), int(helpful)

    def community_counts(self) -> tuple[int, int, int, int]:
        """Return (problems, solved problems, comments, upvotes)."""
        problems = self._session.scalar(select(func.count()).select_from(Problem)) or 0
        solved = self._session.scalar(
            select(func.count())
            .select_from(Problem)
            .where(Problem.status == ProblemStatus.SOLVED)
        ) or 0
        comments = self._session.scalar(
            select(func.count()).select_from(ProblemComment)
        ) or 0
        upvotes = self._session.scalar(
            select(func.count()).select_from(ProblemVote)
        ) or 0
        return int(problems), int(solved), int(comments), int(upvotes)

    def _conditions(
        self,
        *,
        keywords: list[str],
        category: ProblemCategory | None,
        severity: ProblemSeverity | None,
        frequency: ProblemFrequency | None,
        status: ProblemStatus | None,
        solved: bool | None,
    ) -> list:
        conditions: list = []

        for keyword in keywords:
            pattern = f"%{_escape_like(keyword)}%"
            conditions.append(
                or_(
                    Problem.title.ilike(pattern, escape="\\"),
                    Problem.description.ilike(pattern, escape="\\"),
                )
            )
        if category is not None:
            conditions.append(Problem.category == category)
        if severity is not None:
            conditions.append(Problem.severity == severity)
        if frequency is not None:
            conditions.append(Problem.frequency == frequency)
        if status is not None:
            conditions.append(Problem.status == status)
        if solved is True:
            conditions.append(Problem.status == ProblemStatus.SOLVED)
        elif solved is False:
            conditions.append(Problem.status != ProblemStatus.SOLVED)

        return conditions

    def _count_columns(self, participant_id: str | None):
        upvotes = (
            select(func.count(ProblemVote.id))
            .where(ProblemVote.problem_id == Problem.id)
            .correlate(Problem)
            .scalar_subquery()
        )
        comments = (
            select(func.count(ProblemComment.id))
            .where(ProblemComment.problem_id == Problem.id)
            .correlate(Problem)
            .scalar_subquery()
        )
        if participant_id:
            voted = (
                select(func.count(ProblemVote.id) > 0)
                .where(
                    ProblemVote.problem_id == Problem.id,
                    ProblemVote.participant_id == participant_id,
                )
                .correlate(Problem)
                .scalar_subquery()
            )
        else:
            voted = literal(False)

        return upvotes, comments, voted
