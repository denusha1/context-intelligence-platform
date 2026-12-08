from os import environ
from pathlib import Path
from uuid import UUID, uuid4

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, select, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import AuditLog, Organization, OrganizationMembership, Profile, Project


def add_auth_user(session: Session, user_id: UUID | None = None) -> UUID:
    user_id = user_id or uuid4()
    session.execute(text("INSERT INTO auth.users (id) VALUES (:id)"), {"id": user_id})
    return user_id


def add_profile(session: Session, full_name: str = "Test User") -> Profile:
    profile = Profile(id=add_auth_user(session), full_name=full_name)
    session.add(profile)
    session.flush()
    return profile


def add_organization(session: Session, slug: str = "test-org") -> Organization:
    organization = Organization(name="Test Organization", slug=slug)
    session.add(organization)
    session.flush()
    return organization


def test_organization_creation(database_session: Session) -> None:
    organization = add_organization(database_session)
    assert organization.id is not None
    assert organization.created_at.tzinfo is not None
    assert organization.status == "active"


def test_organization_slug_is_unique(database_session: Session) -> None:
    add_organization(database_session)
    database_session.add(Organization(name="Duplicate", slug="test-org"))
    with pytest.raises(IntegrityError):
        database_session.flush()


def test_profile_creation_uses_supabase_user_id(database_session: Session) -> None:
    profile = add_profile(database_session, full_name="Ari Engineer")
    assert profile.full_name == "Ari Engineer"
    assert profile.id is not None
    assert profile.created_at.tzinfo is not None


def test_profile_row_policy_only_exposes_the_current_user(database_session: Session) -> None:
    own_profile = add_profile(database_session, "Current User")
    other_profile = add_profile(database_session, "Other User")
    database_session.execute(text("SET LOCAL ROLE authenticated"))
    database_session.execute(
        text("SELECT set_config('request.jwt.claim.sub', :user_id, true)"),
        {"user_id": str(own_profile.id)},
    )

    visible_ids = set(database_session.scalars(select(Profile.id)))
    assert visible_ids == {own_profile.id}
    assert other_profile.id not in visible_ids


def test_user_can_join_multiple_organizations(database_session: Session) -> None:
    profile = add_profile(database_session)
    first = add_organization(database_session, "first-org")
    second = add_organization(database_session, "second-org")
    database_session.add_all(
        [
            OrganizationMembership(organization_id=first.id, user_id=profile.id, role="owner"),
            OrganizationMembership(organization_id=second.id, user_id=profile.id, role="member"),
        ]
    )
    database_session.flush()
    assert len(profile.memberships) == 2


def test_duplicate_membership_is_rejected(database_session: Session) -> None:
    profile = add_profile(database_session)
    organization = add_organization(database_session)
    database_session.add(
        OrganizationMembership(organization_id=organization.id, user_id=profile.id)
    )
    database_session.flush()
    database_session.add(
        OrganizationMembership(organization_id=organization.id, user_id=profile.id)
    )
    with pytest.raises(IntegrityError):
        database_session.flush()


def test_project_organization_ownership_and_unique_slug(database_session: Session) -> None:
    profile = add_profile(database_session)
    first = add_organization(database_session, "first-org")
    second = add_organization(database_session, "second-org")
    project = Project(
        organization_id=first.id,
        name="Platform API",
        slug="platform-api",
        created_by=profile.id,
    )
    database_session.add(project)
    database_session.flush()
    assert project.organization_id == first.id

    database_session.add(
        Project(organization_id=second.id, name="Other Platform", slug="platform-api")
    )
    database_session.flush()

    database_session.add(Project(organization_id=first.id, name="Duplicate", slug="platform-api"))
    with pytest.raises(IntegrityError):
        database_session.flush()


def test_foreign_keys_reject_missing_auth_user_and_organization(database_session: Session) -> None:
    database_session.add(Profile(id=uuid4(), full_name="Orphan profile"))
    with pytest.raises(IntegrityError):
        database_session.flush()
    database_session.rollback()

    database_session.add(Project(organization_id=uuid4(), name="Orphan", slug="orphan"))
    with pytest.raises(IntegrityError):
        database_session.flush()


def test_audit_log_insertion_and_immutability(database_session: Session) -> None:
    profile = add_profile(database_session)
    organization = add_organization(database_session)
    entry = AuditLog(
        organization_id=organization.id,
        actor_user_id=profile.id,
        action="project.created",
        resource_type="project",
        resource_id=uuid4(),
        metadata_json={"source": "test"},
    )
    database_session.add(entry)
    database_session.flush()
    assert entry.metadata_json == {"source": "test"}
    assert entry.created_at.tzinfo is not None

    entry.action = "project.changed"
    with pytest.raises(ValueError, match="append-only"):
        database_session.flush()


def test_alembic_downgrade_and_reupgrade(test_database_engine: Engine) -> None:
    backend_dir = Path(__file__).resolve().parents[1]
    config = Config(str(backend_dir / "alembic.ini"))
    config.set_main_option("script_location", str(backend_dir / "migrations"))
    config.set_main_option("sqlalchemy.url", environ["TEST_DATABASE_URL"].replace("%", "%%"))

    command.downgrade(config, "base")
    assert not inspect(test_database_engine).has_table("organizations")
    assert inspect(test_database_engine).has_table("users", schema="auth")

    command.upgrade(config, "head")
    for table_name in (
        "organizations",
        "profiles",
        "organization_memberships",
        "projects",
        "audit_logs",
    ):
        assert inspect(test_database_engine).has_table(table_name)
