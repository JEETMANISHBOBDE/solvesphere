"""Create the database schema without starting the API server.

Usage (from backend/):
    python -m scripts.init_db
"""

from app.core.database import init_db

if __name__ == "__main__":
    init_db()
    print("Database schema is ready.")
