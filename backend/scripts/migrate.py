"""Apply database schema migrations.

Usage (from backend/):
    python -m scripts.migrate
"""

from app.core.database import engine, init_db
from app.core.migrations import run_migrations

if __name__ == "__main__":
    init_db()
    applied = run_migrations(engine)
    if applied:
        print("Applied migrations: " + ", ".join(applied))
    else:
        print("No pending migrations.")
