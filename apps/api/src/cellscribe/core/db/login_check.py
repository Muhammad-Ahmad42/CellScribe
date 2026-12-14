import logging

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

logger = logging.getLogger("cellscribe.startup")

LOGIN_ATTRIBUTES = text(
    """
    SELECT r.rolsuper, r.rolbypassrls,
           EXISTS (SELECT 1 FROM pg_roles o WHERE o.rolname = 'cs_owner')
             AND pg_has_role(current_user, 'cs_owner', 'MEMBER'),
           EXISTS (SELECT 1 FROM pg_roles d WHERE d.rolname = 'cs_definer')
             AND pg_has_role(current_user, 'cs_definer', 'MEMBER'),
           EXISTS (SELECT 1 FROM pg_roles p
                    WHERE p.oid <> r.oid AND (p.rolsuper OR p.rolbypassrls)
                      AND pg_has_role(current_user, p.oid, 'MEMBER')),
           EXISTS (SELECT 1 FROM pg_roles f
                    WHERE f.rolname IN ('pg_read_server_files', 'pg_write_server_files',
                                        'pg_execute_server_program')
                      AND pg_has_role(current_user, f.oid, 'MEMBER'))
      FROM pg_roles r WHERE r.rolname = current_user
    """
)
PROBLEMS = (
    "is a superuser",
    "has BYPASSRLS",
    "is a member of cs_owner",
    "is a member of cs_definer",
    "is a member of a role with superuser or BYPASSRLS",
    "is a member of a server file or program role",
)


class UnsafeLoginError(RuntimeError):
    pass


async def login_problems(engine: AsyncEngine) -> list[str]:
    async with engine.connect() as connection:
        row = (await connection.execute(LOGIN_ATTRIBUTES)).one()
    return [problem for problem, present in zip(PROBLEMS, row, strict=True) if present]


async def refuse_unsafe_login(engine: AsyncEngine) -> None:
    found = await login_problems(engine)
    if found:
        message = "refusing to start: the API's database login " + " and ".join(found)
        logger.critical(message)
        raise UnsafeLoginError(message)


# B100: the API refuses to start when its database login, or any role it belongs to, could bypass security.
