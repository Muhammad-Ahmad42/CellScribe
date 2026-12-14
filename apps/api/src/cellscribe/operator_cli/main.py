import argparse
import asyncio
import os
from collections.abc import Mapping, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.db.engine import create_database_engine, session_factory
from cellscribe.core.db.settings import load_database_settings
from cellscribe.core.operator import operator_transaction
from cellscribe.operator_cli import commands


def parser() -> argparse.ArgumentParser:
    found = argparse.ArgumentParser(prog="cellscribe.operator_cli")
    found.add_argument("--operator", required=True, help="the person running the command")
    sub = found.add_subparsers(dest="command", required=True)
    provision = sub.add_parser("provision-organisation")
    provision.add_argument("--name", required=True)
    provision.add_argument("--admin-email", required=True)
    invite = sub.add_parser("invite-organisation-admin")
    invite.add_argument("--organisation", type=UUID, required=True)
    invite.add_argument("--email", required=True)
    for name in ("mark-support", "unmark-support"):
        sub.add_parser(name).add_argument("--user", type=UUID, required=True)
    return found


async def run(arguments: argparse.Namespace, environ: Mapping[str, str]) -> str:
    engine = create_database_engine(load_database_settings("operator", environ), pool_size=1, max_overflow=0)
    try:
        async with operator_transaction(session_factory(engine), arguments.operator) as session:
            return await dispatch(session, arguments)
    finally:
        await engine.dispose()


async def dispatch(session: AsyncSession, arguments: argparse.Namespace) -> str:
    match arguments.command:
        case "provision-organisation":
            return str(await commands.provision_organisation(session, arguments.name, arguments.admin_email))
        case "invite-organisation-admin":
            return str(
                await commands.invite_organisation_admin(session, arguments.organisation, arguments.email)
            )
        case _:
            marked = arguments.command == "mark-support"
            return str(await commands.mark_support(session, arguments.user, marked)).lower()


def main(argv: Sequence[str] | None = None, environ: Mapping[str, str] | None = None) -> None:
    arguments = parser().parse_args(argv)
    print(asyncio.run(run(arguments, os.environ if environ is None else environ)))


# The operator command's argument parser and entry point; it prints IDs only.
