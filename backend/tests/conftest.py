"""Test fixtures.

The suite runs against SQLite by default so it needs no external services.
Point TEST_DATABASE_URL at a PostgreSQL database to exercise the real engine:

    TEST_DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/solvesphere_test pytest
"""

import os
import tempfile
from pathlib import Path

TEST_DB_PATH = Path(tempfile.gettempdir()) / "solvesphere_api_test.db"
USING_EXTERNAL_DATABASE = bool(os.environ.get("TEST_DATABASE_URL"))

if not USING_EXTERNAL_DATABASE:
    TEST_DB_PATH.unlink(missing_ok=True)
    os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"
else:
    os.environ["DATABASE_URL"] = os.environ["TEST_DATABASE_URL"]

os.environ["AUTO_CREATE_TABLES"] = "true"
os.environ["ENVIRONMENT"] = "test"
os.environ["ADMIN_API_KEY"] = "test-admin-key"
os.environ["OPENAI_API_KEY"] = ""
os.environ["SMTP_HOST"] = ""
os.environ["AUTH_REQUIRE_VERIFIED_EMAIL"] = "false"
os.environ["FRONTEND_ORIGIN"] = "http://localhost:3000"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import delete  # noqa: E402

from app.core.database import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.account import (  # noqa: E402
    Account, AccountActionToken, AccountSession, AccountSubmission, ProblemReport,
    RequestQuota, SavedProblem, SavedTool,
)
from app.models.community import (  # noqa: E402
    CommentHelpfulVote,
    ProblemComment,
    ProblemVote,
)
from app.models.problem import Problem  # noqa: E402


def _clear_database() -> None:
    with SessionLocal() as session:
        # Order matters for databases that enforce foreign keys.
        session.execute(delete(CommentHelpfulVote))
        session.execute(delete(ProblemComment))
        session.execute(delete(ProblemVote))
        session.execute(delete(ProblemReport))
        session.execute(delete(SavedProblem))
        session.execute(delete(SavedTool))
        session.execute(delete(AccountSubmission))
        session.execute(delete(AccountSession))
        session.execute(delete(AccountActionToken))
        session.execute(delete(Account))
        session.execute(delete(RequestQuota))
        session.execute(delete(Problem))
        session.commit()


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        _clear_database()
        yield test_client


@pytest.fixture(autouse=True)
def clean_database(client):
    yield
    client.cookies.clear()
    _clear_database()


def pytest_sessionfinish(session, exitstatus):  # noqa: ARG001
    engine.dispose()
    if not USING_EXTERNAL_DATABASE:
        TEST_DB_PATH.unlink(missing_ok=True)
