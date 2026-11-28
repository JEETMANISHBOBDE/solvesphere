import logging
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.engine import Engine

logger = logging.getLogger(__name__)

SCHEMA_MIGRATIONS_DDL = """
CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(64) PRIMARY KEY,
    description VARCHAR(255) NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
)
"""


@dataclass(frozen=True)
class Migration:
    version: str
    description: str
    statements: tuple[str, ...]


# Idempotent, forward-only migrations. New tables are also covered by
# SQLAlchemy's create_all for fresh databases; the ALTER is what upgrades an
# existing problems table created before the community phase.
MIGRATIONS: tuple[Migration, ...] = (
    Migration(
        version="20261111_community_experience",
        description="Problem status, comments, votes and helpful marks",
        statements=(
            "ALTER TABLE problems ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'open'",
            "CREATE INDEX IF NOT EXISTS ix_problems_status ON problems (status)",
            """
            CREATE TABLE IF NOT EXISTS problem_comments (
                id SERIAL PRIMARY KEY,
                problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
                parent_id INTEGER NULL REFERENCES problem_comments(id) ON DELETE CASCADE,
                participant_id VARCHAR(64) NOT NULL,
                author_name VARCHAR(60) NULL,
                body TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
            """,
            "CREATE INDEX IF NOT EXISTS ix_problem_comments_problem_id ON problem_comments (problem_id)",
            "CREATE INDEX IF NOT EXISTS ix_problem_comments_parent_id ON problem_comments (parent_id)",
            "CREATE INDEX IF NOT EXISTS ix_problem_comments_participant_id ON problem_comments (participant_id)",
            "CREATE INDEX IF NOT EXISTS ix_problem_comments_problem_created ON problem_comments (problem_id, created_at)",
            """
            CREATE TABLE IF NOT EXISTS problem_votes (
                id SERIAL PRIMARY KEY,
                problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
                participant_id VARCHAR(64) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                CONSTRAINT uq_problem_votes_problem_participant
                    UNIQUE (problem_id, participant_id)
            )
            """,
            "CREATE INDEX IF NOT EXISTS ix_problem_votes_problem_id ON problem_votes (problem_id)",
            "CREATE INDEX IF NOT EXISTS ix_problem_votes_participant_id ON problem_votes (participant_id)",
            """
            CREATE TABLE IF NOT EXISTS comment_helpful_votes (
                id SERIAL PRIMARY KEY,
                comment_id INTEGER NOT NULL REFERENCES problem_comments(id) ON DELETE CASCADE,
                participant_id VARCHAR(64) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                CONSTRAINT uq_comment_helpful_comment_participant
                    UNIQUE (comment_id, participant_id)
            )
            """,
            "CREATE INDEX IF NOT EXISTS ix_comment_helpful_votes_comment_id ON comment_helpful_votes (comment_id)",
            "CREATE INDEX IF NOT EXISTS ix_comment_helpful_votes_participant_id ON comment_helpful_votes (participant_id)",
        ),
    ),
    Migration(
        version="20261124_account_email",
        description="Account email verification timestamp",
        statements=(
            "ALTER TABLE accounts ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ",
        ),
    ),
)


def run_migrations(engine: Engine) -> list[str]:
    """Apply pending migrations and return the versions that ran.

    SQLite is used only by the test suite, where ``create_all`` builds the
    schema; PostgreSQL (development and production) uses these migrations.
    """
    if engine.dialect.name != "postgresql":
        logger.debug("Skipping SQL migrations for %s", engine.dialect.name)
        return []

    with engine.begin() as connection:
        connection.execute(text(SCHEMA_MIGRATIONS_DDL))
        applied = {
            row[0]
            for row in connection.execute(text("SELECT version FROM schema_migrations"))
        }

    newly_applied: list[str] = []
    for migration in MIGRATIONS:
        if migration.version in applied:
            continue

        with engine.begin() as connection:
            for statement in migration.statements:
                connection.execute(text(statement))
            connection.execute(
                text(
                    "INSERT INTO schema_migrations (version, description) "
                    "VALUES (:version, :description)"
                ),
                {"version": migration.version, "description": migration.description},
            )

        newly_applied.append(migration.version)
        logger.info("Applied migration %s", migration.version)

    return newly_applied
