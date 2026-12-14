from collections.abc import Mapping, Sequence
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery import repository
from cellscribe.modules.workflow import service as workflow

SUBJECT = "compliance_pack"
DECISION = "compliance_pack_decision"


def prefixed(row: Mapping[str, Any]) -> str:
    return f"sha256:{row['content_hash']}"


def cover_of(row: Mapping[str, Any]) -> Mapping[str, Any]:
    return dict((row["structure"] or {}).get("pack", {}).get("cover_note", {}))


def held_of(row: Mapping[str, Any]) -> int:
    return len(cover_of(row).get("check", {}).get("mismatches", []))


def _editors(row: Mapping[str, Any]) -> frozenset[UUID]:
    author = cover_of(row).get("written_by", {})
    return frozenset({UUID(author["user_id"])}) if author.get("user_id") else frozenset()


def _check(row: Mapping[str, Any]) -> workflow.NumberCheck:
    found = cover_of(row).get("check", {})
    return workflow.NumberCheck(found.get("matched", 0), found.get("total", 0), held_of(row))


class PackSubject:
    async def describe(
        self, session: AsyncSession, ids: Sequence[UUID]
    ) -> Mapping[UUID, workflow.SubjectInfo]:
        found: dict[UUID, workflow.SubjectInfo] = {}
        for pack_id in ids:
            row = await repository.get_report(session, pack_id)
            if row is None or row["kind"] != "compliance_pack" or row["content_hash"] is None:
                continue
            found[pack_id] = workflow.SubjectInfo(
                title=str(row["title"]),
                label="Compliance pack",
                content_hash=prefixed(row),
                number_check=_check(row),
                built_at=row["built_at"],
                sent_at=row["sent_at"],
                target_nav="reports.compliancePack",
                target_params={"packId": str(pack_id)},
                editors=_editors(row),
                superseded=row["status"] == "failed",
            )
        return found

    async def check(self, session: AsyncSession, subject_id: UUID, content_hash: str) -> workflow.Verdict:
        await repository.lock_report(session, subject_id)
        row = await repository.get_report(session, subject_id)
        if row is None or row["kind"] != "compliance_pack":
            return workflow.Verdict(False, "not_found")
        if row["status"] != "waiting_for_approval":
            return workflow.Verdict(False, "not_waiting")
        if prefixed(row) != content_hash:
            return workflow.Verdict(False, "content_changed")
        if held_of(row):
            return workflow.Verdict(False, "figure_held")
        return workflow.Verdict(True)


def register() -> None:
    workflow.register_subject(SUBJECT, PackSubject(), DECISION)


# The compliance pack as an approval subject: described from its frozen pack, checked by hash and figures.
