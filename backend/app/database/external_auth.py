"""Reference the Supabase-owned auth.users table without managing it in migrations."""

from sqlalchemy import Column, MetaData, Table, Uuid

auth_users = Table(
    "users",
    MetaData(),
    Column("id", Uuid(as_uuid=True)),
    schema="auth",
)
