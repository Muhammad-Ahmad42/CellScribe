from collections import Counter
from collections.abc import Sequence
from datetime import datetime

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from cellscribe.seed import statements
from cellscribe.seed.agent_rows import AGENT_COUNTED, write_agent
from cellscribe.seed.analysis_rows import ANALYSIS_COUNTED, write_analysis
from cellscribe.seed.clock import Shift
from cellscribe.seed.delivery_rows import DELIVERY_COUNTED, write_delivery
from cellscribe.seed.job_rows import job_values
from cellscribe.seed.load_rows import LOAD_COUNTED, write_loads
from cellscribe.seed.records import SeedData

Connection = psycopg.Connection[tuple[object, ...]]
COUNTED = (
    "organisations",
    "workspaces",
    "people",
    "org_admins",
    "memberships",
    "invitations",
    "jobs",
    *LOAD_COUNTED,
    *ANALYSIS_COUNTED,
    *AGENT_COUNTED,
    *DELIVERY_COUNTED,
)


def put(
    connection: Connection, counts: Counter[str], name: str, statement: sql.SQL, values: Sequence[object]
) -> None:
    counts[name] += max(connection.execute(statement, values).rowcount, 0)


def write_directory(connection: Connection, data: SeedData, issuer: str, counts: Counter[str]) -> None:
    for org in data.organisations:
        put(connection, counts, "organisations", statements.ORGANISATION, (org.id, org.name, org.kind))
    for space in data.workspaces:
        placed = (space.id, space.organisation_id, space.name, space.time_zone, space.data_region)
        put(connection, counts, "workspaces", statements.WORKSPACE, placed)
    for person in data.people:
        subject = str(person.id)
        account = (person.id, issuer, subject, person.email, person.display_name, person.locale)
        put(connection, counts, "people", statements.PERSON, account)


def write_access(connection: Connection, data: SeedData, shift: Shift, counts: Counter[str]) -> None:
    for admin in data.org_admins:
        put(connection, counts, "org_admins", statements.ORG_ADMIN, (admin.organisation, admin.person))
    for member in data.memberships:
        ended = None if member.active else shift.at(member.started_at)
        held = (member.workspace, member.person, member.role, shift.at(member.started_at), ended)
        put(connection, counts, "memberships", statements.MEMBERSHIP, held)
    for invite in data.invitations:
        invited = (
            invite.id,
            invite.organisation,
            invite.workspace,
            invite.role,
            invite.email,
            invite.invited_by,
            shift.at(invite.created_at),
            shift.at(invite.expires_at),
        )
        put(connection, counts, "invitations", statements.INVITATION, invited)


def write_jobs(
    connection: Connection, data: SeedData, shift: Shift, now: datetime, counts: Counter[str]
) -> None:
    for job in data.jobs:
        put(connection, counts, "jobs", statements.JOB, job_values(job, shift, now))
    connection.execute(statements.JOB_SEQUENCE)


def record_events(connection: Connection, data: SeedData, counts: Counter[str]) -> None:
    if not any(counts[name] for name in COUNTED):
        return
    detail = Jsonb({name: counts[name] for name in COUNTED})
    for space in data.workspaces:
        connection.execute(statements.WORKSPACE_EVENT, (space.id, f"workspace:{space.id}", detail))
    connection.execute(statements.PLATFORM_EVENT, (detail,))


def write_seed(
    connection: Connection, data: SeedData, shift: Shift, issuer: str, now: datetime
) -> Counter[str]:
    counts: Counter[str] = Counter()
    with connection.transaction():
        write_directory(connection, data, issuer, counts)
        write_access(connection, data, shift, counts)
        write_jobs(connection, data, shift, now, counts)
        write_loads(connection, data, shift, counts)
        write_analysis(connection, data, shift, counts)
        write_agent(connection, data, shift, counts)
        write_delivery(connection, data, shift, counts)
        record_events(connection, data, counts)
    return counts


# Writes the whole seed in one transaction and returns how many rows each table gained.
