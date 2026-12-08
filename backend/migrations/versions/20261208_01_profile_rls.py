"""Enable user-scoped row policies for profiles.

Revision ID: 20261208_01
Revises: 20261207_01
Create Date: 2026-12-08
"""

from collections.abc import Sequence

from alembic import op

revision: str = "20261208_01"
down_revision: str | None = "20261207_01"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY")
    op.execute(
        """
        CREATE POLICY profiles_select_self ON public.profiles
        FOR SELECT TO authenticated
        USING ((SELECT auth.uid()) = id)
        """
    )
    op.execute(
        """
        CREATE POLICY profiles_update_self ON public.profiles
        FOR UPDATE TO authenticated
        USING ((SELECT auth.uid()) = id)
        WITH CHECK ((SELECT auth.uid()) = id)
        """
    )
    op.execute("GRANT SELECT, UPDATE ON public.profiles TO authenticated")


def downgrade() -> None:
    op.execute("DROP POLICY IF EXISTS profiles_update_self ON public.profiles")
    op.execute("DROP POLICY IF EXISTS profiles_select_self ON public.profiles")
    op.execute("REVOKE SELECT, UPDATE ON public.profiles FROM authenticated")
    op.execute("ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY")
