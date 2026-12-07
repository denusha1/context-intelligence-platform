from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from app.core.config import get_settings


def create_database_engine() -> Engine | None:
    url = get_settings().database_url
    if not url:
        return None
    return create_engine(url, pool_pre_ping=True)


engine = create_database_engine()


def check_database() -> bool:
    if engine is None:
        return True
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return True


def get_connection() -> Generator:
    if engine is None:
        raise RuntimeError("Database is not configured")
    with engine.connect() as connection:
        yield connection
