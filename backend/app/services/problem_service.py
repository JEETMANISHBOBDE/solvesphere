from app.core.exceptions import ProblemNotFoundError
from app.models.problem import Problem
from app.repositories.problem_repository import ProblemRepository
from app.schemas.problem import ProblemCreate


class ProblemService:
    """Business rules for submitting and reading problems."""

    def __init__(self, repository: ProblemRepository) -> None:
        self._repository = repository

    def submit(self, payload: ProblemCreate) -> Problem:
        return self._repository.create(payload)

    def list(self, *, skip: int, limit: int) -> tuple[list[Problem], int]:
        return self._repository.list(skip=skip, limit=limit)

    def get(self, problem_id: int) -> Problem:
        problem = self._repository.get(problem_id)
        if problem is None:
            raise ProblemNotFoundError(problem_id)
        return problem
