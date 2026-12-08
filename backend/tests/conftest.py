import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import Session


@pytest.fixture(scope="session")
def test_database_engine() -> Iterator[Engine]:
    database_url = os.getenv("TEST_DATABASE_URL")
    if not database_url:
        pytest.skip(
            "Set TEST_DATABASE_URL to an isolated PostgreSQL database whose name contains 'test'"
        )

    parsed_url = make_url(database_url)
    database_name = parsed_url.database or ""
    if "test" not in database_name.lower():
        raise RuntimeError(
            "Refusing to run database tests unless the database name contains 'test'"
        )
    local_hosts = {"localhost", "127.0.0.1", "::1"}
    socket_host = parsed_url.query.get("host")
    hostaddr = parsed_url.query.get("hostaddr")
    has_remote_host = (
        parsed_url.host not in {None, *local_hosts}
        or (hostaddr is not None and hostaddr not in local_hosts)
        or (
            socket_host is not None
            and not socket_host.startswith("/")
            and socket_host not in local_hosts
        )
        or "service" in parsed_url.query
    )
    if has_remote_host:
        raise RuntimeError("Refusing to run database tests against a non-local database host")

    engine = create_engine(database_url, pool_pre_ping=True)
    with engine.begin() as connection:
        # This auth.users stub is test-only; application migrations never manage Supabase auth.
        connection.execute(text("CREATE SCHEMA IF NOT EXISTS auth"))
        connection.execute(text("CREATE TABLE IF NOT EXISTS auth.users (id UUID PRIMARY KEY)"))
        connection.execute(
            text(
                "CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID "
                "LANGUAGE sql STABLE AS $$ "
                "SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID $$"
            )
        )
        connection.execute(
            text(
                "DO $block$ BEGIN CREATE ROLE authenticated NOLOGIN; "
                "EXCEPTION WHEN duplicate_object THEN NULL; END $block$"
            )
        )
        connection.execute(text("GRANT USAGE ON SCHEMA auth TO authenticated"))
        connection.execute(text("GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated"))

    backend_dir = Path(__file__).resolve().parents[1]
    alembic_config = Config(str(backend_dir / "alembic.ini"))
    alembic_config.set_main_option("script_location", str(backend_dir / "migrations"))
    alembic_config.set_main_option("sqlalchemy.url", database_url.replace("%", "%%"))
    os.environ["DATABASE_URL"] = database_url

    table_names = set(inspect(engine).get_table_names())
    if "alembic_version" in table_names:
        command.downgrade(alembic_config, "base")
    else:
        app_tables = {
            "organizations",
            "profiles",
            "organization_memberships",
            "projects",
            "audit_logs",
        }
        if table_names & app_tables:
            raise RuntimeError(
                "Test database contains application tables without Alembic version state"
            )

    command.upgrade(alembic_config, "head")
    yield engine
    engine.dispose()


@pytest.fixture
def database_session(test_database_engine: Engine):
    connection = test_database_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()
