from collections import Counter

import psycopg
from psycopg import sql

from cellscribe.seed.clock import Shift
from cellscribe.seed.records import SeedData

Connection = psycopg.Connection[tuple[object, ...]]
AGENT_COUNTED = ("agent_settings", "sender_allowlist")
SETTING = sql.SQL(
    "INSERT INTO agent.setting (workspace_id, inside_domains) VALUES (%s, %s) "
    "ON CONFLICT (workspace_id) DO UPDATE SET inside_domains = EXCLUDED.inside_domains "
    "WHERE agent.setting.version = 1 AND agent.setting.updated_by IS NULL "
    "AND agent.setting.inside_domains = '{}'"
)
SENDER = sql.SQL(
    "INSERT INTO intake.sender_allowlist (id, workspace_id, pattern, kind, note, added_at) "
    "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING"
)


def write_agent(connection: Connection, data: SeedData, shift: Shift, counts: Counter[str]) -> None:
    for setting in data.agent_settings:
        done = connection.execute(SETTING, (setting.workspace, setting.inside_domains))
        counts["agent_settings"] += max(done.rowcount, 0)
    for sender in data.sender_allowlist:
        values = (
            sender.id,
            sender.workspace,
            sender.pattern,
            sender.kind,
            sender.note,
            shift.at(sender.added_at),
        )
        counts["sender_allowlist"] += max(connection.execute(SENDER, values).rowcount, 0)


# The seed's email-agent rows: company domains (only while untouched) and the sender allow-list.
