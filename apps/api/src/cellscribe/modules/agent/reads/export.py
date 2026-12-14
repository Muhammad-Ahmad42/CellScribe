import csv
import io
from datetime import date
from zoneinfo import ZoneInfo

from cellscribe.modules.agent.schemas_replies import SentReply

HEADER = ("Subject", "Kind", "To", "Released", "Approved by", "Sent", "Thread")
KINDS = {"reply": "Reply", "complaint_reply": "Complaint reply", "external_reply": "External reply"}
FORMULA = ("=", "+", "-", "@", "\t", "\r")


def guarded(value: str) -> str:
    return "'" + value if value.startswith(FORMULA) else value


def line_of(each: SentReply, zone: ZoneInfo) -> list[str]:
    who = each.approver["name"] if each.approver else ""
    to = ", ".join(str(found["label"]) for found in each.recipients)
    released = "On its own" if each.release == "on_its_own" else "Approved"
    sent = each.sent_at.astimezone(zone).isoformat(timespec="seconds")
    cells = [each.subject, KINDS[each.kind], to, released, str(who), sent, each.thread_subject]
    return [guarded(cell) for cell in cells]


def to_csv(rows: list[SentReply], zone: ZoneInfo) -> str:
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\r\n")
    writer.writerow(HEADER)
    for each in rows:
        writer.writerow(line_of(each, zone))
    return out.getvalue()


def file_name(day: date) -> str:
    return f"sent-replies-{day.isoformat()}.csv"


# The sent-replies CSV: seven columns, every cell guarded against formulas, times in the workspace's zone.
