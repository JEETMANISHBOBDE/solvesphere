import hashlib

from app.core.exceptions import (
    CommentNotFoundError,
    InvalidCommentOperationError,
    ProblemNotFoundError,
)
from app.models.community import ProblemComment
from app.models.enums import (
    ProblemCategory,
    ProblemFrequency,
    ProblemSeverity,
    ProblemSort,
    ProblemStatus,
)
from app.models.problem import Problem
from app.repositories.comment_repository import CommentRepository
from app.repositories.problem_repository import ProblemRepository
from app.repositories.vote_repository import VoteRepository
from app.schemas.community import (
    CommentCreate,
    CommentRead,
    CommunityStats,
    HelpfulResponse,
    ProblemStats,
    VoteResponse,
)
from app.schemas.problem import ProblemCreate, ProblemRead, ProblemSummary


class ProblemService:
    """Business rules for submitting, reading and moderating problems."""

    def __init__(self, repository: ProblemRepository) -> None:
        self._repository = repository

    def submit(self, payload: ProblemCreate, account_id: int | None = None) -> Problem:
        return self._repository.create(payload, account_id)

    def search(
        self,
        *,
        keywords: list[str],
        category: ProblemCategory | None,
        severity: ProblemSeverity | None,
        frequency: ProblemFrequency | None,
        status: ProblemStatus | None,
        solved: bool | None,
        sort: ProblemSort,
        skip: int,
        limit: int,
        participant_id: str | None,
    ) -> tuple[list[ProblemSummary], int, int]:
        rows, total, total_submitted = self._repository.list_with_counts(
            keywords=keywords,
            category=category,
            severity=severity,
            frequency=frequency,
            status=status,
            solved=solved,
            sort=sort,
            skip=skip,
            limit=limit,
            participant_id=participant_id,
        )
        return [self._to_summary(row) for row in rows], total, total_submitted

    def detail(self, problem_id: int, participant_id: str | None) -> ProblemSummary:
        row = self._repository.get_with_counts(problem_id, participant_id)
        if row is None:
            raise ProblemNotFoundError(problem_id)
        return self._to_summary(row)

    def get(self, problem_id: int) -> Problem:
        problem = self._repository.get(problem_id)
        if problem is None:
            raise ProblemNotFoundError(problem_id)
        return problem

    def update_status(self, problem_id: int, status: ProblemStatus) -> Problem:
        problem = self.get(problem_id)
        return self._repository.update_status(problem, status)

    def stats(self, problem_id: int) -> ProblemStats:
        problem = self.get(problem_id)
        upvotes, comments, helpful = self._repository.counts(problem_id)
        return ProblemStats(
            problem_id=problem.id,
            status=problem.status,
            upvotes=upvotes,
            comments=comments,
            helpful_marks=helpful,
        )

    def community_stats(self) -> CommunityStats:
        problems, solved, comments, upvotes = self._repository.community_counts()
        return CommunityStats(
            problems=problems,
            solved=solved,
            comments=comments,
            upvotes=upvotes,
        )

    @staticmethod
    def _to_summary(row) -> ProblemSummary:
        base = ProblemRead.model_validate(row.problem)
        return ProblemSummary(
            **base.model_dump(),
            upvote_count=row.upvote_count,
            comment_count=row.comment_count,
            has_upvoted=row.has_upvoted,
        )


class VoteService:
    """Upvote rules: one vote per participant, toggle through add/remove."""

    def __init__(
        self, problem_repository: ProblemRepository, vote_repository: VoteRepository
    ) -> None:
        self._problems = problem_repository
        self._votes = vote_repository

    def set_upvote(
        self, problem_id: int, participant_id: str, upvoted: bool
    ) -> VoteResponse:
        problem = self._problems.get(problem_id)
        if problem is None:
            raise ProblemNotFoundError(problem_id)

        if upvoted:
            self._votes.add(problem_id, participant_id)
        else:
            self._votes.remove(problem_id, participant_id)

        return VoteResponse(
            problem_id=problem_id,
            upvoted=upvoted,
            upvote_count=self._votes.count(problem_id),
        )


class CommentService:
    """Discussion rules: one reply level, helpful marks and guest identity."""

    def __init__(
        self, problem_repository: ProblemRepository, comment_repository: CommentRepository
    ) -> None:
        self._problems = problem_repository
        self._comments = comment_repository

    def create(
        self, problem_id: int, participant_id: str, payload: CommentCreate
    ) -> CommentRead:
        problem = self._problems.get(problem_id)
        if problem is None:
            raise ProblemNotFoundError(problem_id)

        if payload.parent_id is not None:
            parent = self._comments.get(payload.parent_id)
            if parent is None or parent.problem_id != problem_id:
                raise CommentNotFoundError(payload.parent_id)
            if parent.parent_id is not None:
                raise InvalidCommentOperationError(
                    "Replies are limited to one level. Reply to the top-level comment instead."
                )

        comment = self._comments.create(
            problem_id=problem_id,
            participant_id=participant_id,
            body=payload.body,
            parent_id=payload.parent_id,
            author_name=payload.author_name,
        )
        return self._to_read(comment, helpful_count=0, has_helped=False, requester=participant_id)

    def list_for_problem(
        self, problem_id: int, participant_id: str | None
    ) -> list[CommentRead]:
        problem = self._problems.get(problem_id)
        if problem is None:
            raise ProblemNotFoundError(problem_id)

        comments = self._comments.list_for_problem(problem_id)
        helpful_counts = self._comments.helpful_counts(problem_id)
        helped_ids = (
            self._comments.helped_comment_ids(problem_id, participant_id)
            if participant_id
            else set()
        )

        nodes: dict[int, CommentRead] = {}
        for comment in comments:
            nodes[comment.id] = self._to_read(
                comment,
                helpful_count=helpful_counts.get(comment.id, 0),
                has_helped=comment.id in helped_ids,
                requester=participant_id,
            )

        roots: list[CommentRead] = []
        for comment in comments:
            node = nodes[comment.id]
            if comment.parent_id is not None and comment.parent_id in nodes:
                nodes[comment.parent_id].replies.append(node)
            else:
                roots.append(node)
        return roots

    def set_helpful(
        self, comment_id: int, participant_id: str, helpful: bool
    ) -> HelpfulResponse:
        comment = self._comments.get(comment_id)
        if comment is None:
            raise CommentNotFoundError(comment_id)

        if helpful and comment.participant_id == participant_id:
            raise InvalidCommentOperationError(
                "You cannot mark your own contribution as helpful."
            )

        if helpful:
            self._comments.add_helpful(comment_id, participant_id)
        else:
            self._comments.remove_helpful(comment_id, participant_id)

        return HelpfulResponse(
            comment_id=comment_id,
            helpful=helpful,
            helpful_count=self._comments.count_helpful(comment_id),
        )

    @staticmethod
    def _to_read(
        comment: ProblemComment,
        *,
        helpful_count: int,
        has_helped: bool,
        requester: str | None,
    ) -> CommentRead:
        return CommentRead(
            id=comment.id,
            problem_id=comment.problem_id,
            parent_id=comment.parent_id,
            body=comment.body,
            author_name=comment.author_name,
            author_label=CommentService._author_label(comment),
            created_at=comment.created_at,
            is_own=requester is not None
            and comment.participant_id == requester,
            helpful_count=helpful_count,
            has_helped=has_helped,
        )

    @staticmethod
    def _author_label(comment: ProblemComment) -> str:
        if comment.author_name:
            return comment.author_name
        digest = hashlib.sha256(comment.participant_id.encode("utf-8")).hexdigest()[:4]
        return f"Guest {digest.upper()}"
