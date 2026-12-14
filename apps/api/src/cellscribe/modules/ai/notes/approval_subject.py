from collections.abc import Mapping, Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai.notes import store
from cellscribe.modules.ai.notes.decision import check_decision
from cellscribe.modules.analysis.service import issue_lines
from cellscribe.modules.workflow.service import NumberCheck, SubjectInfo, Verdict


class NoteSubject:
    async def describe(self, session: AsyncSession, ids: Sequence[UUID]) -> Mapping[UUID, SubjectInfo]:
        found: dict[UUID, SubjectInfo] = {}
        for note_id in ids:
            info = await self.one(session, note_id)
            if info is not None:
                found[note_id] = info
        return found

    async def one(self, session: AsyncSession, note_id: UUID) -> SubjectInfo | None:
        note = await store.get_note(session, note_id)
        version = None if note is None else await store.latest_version(session, note_id)
        if note is None or version is None:
            return None
        check = await store.check_of(session, note_id, version.version)
        line = (await issue_lines(session, [note.issue_id])).get(note.issue_id)
        held = 0 if check is None or check.passed else max(check.total - check.matched, 1)
        matched, total = (0, 0) if check is None else (check.matched, check.total)
        editors = (
            frozenset({version.written_by})
            if version.written_kind == "person" and version.written_by
            else frozenset()
        )
        cell = line.cell_name if line else "Issue"
        return SubjectInfo(
            title=f"{cell} · {line.kpi_name}" if line else cell,
            label=cell,
            content_hash=version.content_hash,
            severity=line.severity if line else None,
            number_check=NumberCheck(matched, total, held),
            built_at=version.created_at,
            target_params={"issueId": str(note.issue_id)},
            editors=editors,
            superseded=bool(line and line.superseded),
        )

    async def check(self, session: AsyncSession, subject_id: UUID, content_hash: str) -> Verdict:
        found = await check_decision(session, subject_id, content_hash)
        return Verdict(found.ok, found.reason)


# The note's subject for approvals: described from ai's store, checked by ai's decision check.
