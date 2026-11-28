import logging
import time
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

_connect_args = (
    {"check_same_thread": False}
    if settings.database_url.startswith("sqlite")
    else {}
)

engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    hide_parameters=True,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""


def get_db() -> Generator[Session, None, None]:
    """Provide a database session per request."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def init_db(retries: int = 5, delay_seconds: float = 1.0) -> None:
    """Create missing tables, retrying briefly while the database starts."""
    from app import models  # noqa: F401  (register all model metadata)

    for attempt in range(1, retries + 1):
        try:
            Base.metadata.create_all(bind=engine)
            return
        except OperationalError:
            if attempt == retries:
                logger.exception(
                    "Database is unreachable at %s",
                    engine.url.render_as_string(hide_password=True),
                )
                raise
            logger.warning(
                "Database not ready (attempt %s/%s); retrying in %.1fs",
                attempt,
                retries,
                delay_seconds,
            )
            time.sleep(delay_seconds)
