from alembic import op

from cellscribe.core.db.history import earlier_function

revision = "p3_25"
down_revision = "p3_24"
branch_labels = None
depends_on = None

STRONG = "FOR UPDATE"
NO_KEY = "FOR NO KEY UPDATE"
REPLACED = {
    "SET_DEACTIVATION": ("p3_17", 3),
    "APPLY_MEMBERSHIP": ("p3_18", 1),
}


def no_key_version(revision_name: str, constant: str, expected: int) -> str:
    body = earlier_function(revision_name, constant)
    if body.count(STRONG) != expected or NO_KEY in body:
        raise LookupError(f"{revision_name}.{constant} does not hold {expected} row locks to soften")
    return body.replace(STRONG, NO_KEY)


def upgrade() -> None:
    for constant, (earlier, expected) in REPLACED.items():
        op.execute(no_key_version(earlier, constant, expected))


def downgrade() -> None:
    for constant, (earlier, _) in REPLACED.items():
        op.execute(earlier_function(earlier, constant))


# B105: offboarding and membership changes take no-key row locks, so audit writes' key locks never block them.
