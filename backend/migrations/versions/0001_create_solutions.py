"""Create solutions and the platform enum."""

import sqlalchemy as sa
from alembic import op

revision = "0001_create_solutions"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "solutions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_ip", sa.Text(), nullable=False),
        sa.Column("variant_id", sa.Text(), nullable=False),
        sa.Column(
            "variant_type",
            sa.Enum("YANDEX", "KOMPEGE", "SHKOLKOVO", name="varianttype"),
            nullable=False,
        ),
        sa.Column("tasks_count", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("solutions")
    sa.Enum(name="varianttype").drop(op.get_bind(), checkfirst=True)
