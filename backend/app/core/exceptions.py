import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger(__name__)


class ProblemNotFoundError(Exception):
    """Raised when a problem id does not exist."""

    def __init__(self, problem_id: int) -> None:
        self.problem_id = problem_id
        super().__init__(f"Problem {problem_id} was not found.")


class CommentNotFoundError(Exception):
    """Raised when a comment id does not exist."""

    def __init__(self, comment_id: int) -> None:
        self.comment_id = comment_id
        super().__init__(f"Comment {comment_id} was not found.")


class InvalidCommentOperationError(Exception):
    """Raised when a comment action violates the discussion rules."""


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def handle_request_validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Validation responses retain field information without echoing passwords or request bodies.
        return JSONResponse(
            status_code=422,
            content={"detail": [
                {key: error[key] for key in ("loc", "msg", "type")}
                for error in exc.errors()
            ]},
        )

    @app.exception_handler(ProblemNotFoundError)
    async def handle_problem_not_found(
        _: Request, exc: ProblemNotFoundError
    ) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(CommentNotFoundError)
    async def handle_comment_not_found(
        _: Request, exc: CommentNotFoundError
    ) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(InvalidCommentOperationError)
    async def handle_invalid_comment_operation(
        _: Request, exc: InvalidCommentOperationError
    ) -> JSONResponse:
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @app.exception_handler(SQLAlchemyError)
    async def handle_database_error(_: Request, exc: SQLAlchemyError) -> JSONResponse:
        logger.exception("Database operation failed", exc_info=exc)
        return JSONResponse(
            status_code=503,
            content={
                "detail": "The database is unavailable right now. Please try again shortly."
            },
        )
