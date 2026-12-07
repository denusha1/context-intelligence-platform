from collections.abc import Generator, Iterator
from contextlib import contextmanager

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def create_database_engine(url: str | None = None) -> Engine | None:
    settings = get_settings()
    url = url if url is not None else settings.database_url
    if not url:
        return None
    return create_engine(
        url,
        pool_pre_ping=True,
        pool_size=settings.database_pool_size,
        max_overflow=settings.database_max_overflow,
        pool_timeout=settings.database_pool_timeout,
        pool_recycle=settings.database_pool_recycle,
    )


engine = create_database_engine()
SessionLocal = (
    sessionmaker(bind=engine, autoflush=False, expire_on_commit=False) if engine else None
)


def check_database() -> bool:
    if engine is None:
        return True
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return True


def get_session() -> Generator[Session, None, None]:
    if SessionLocal is None:
        raise RuntimeError("Database is not configured")
    session = SessionLocal()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


@contextmanager
def transactional_session() -> Iterator[Session]:
    """Provide a session that commits on success and rolls back on failure."""
    if SessionLocal is None:
        raise RuntimeError("Database is not configured")
    with SessionLocal.begin() as session:
        yield session
