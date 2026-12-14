import asyncio
import logging
from typing import Any, cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.context import JobContext
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.outside import recipients
from cellscribe.modules.delivery.packs import reads
from cellscribe.modules.delivery.packs import repository as packs
from cellscribe.modules.delivery.packs.cover import build_cover
from cellscribe.modules.delivery.packs.manifest import build_manifest, label_of
from cellscribe.modules.delivery.reports.files import pdf_key, period_text
from cellscribe.modules.delivery.reports.manifest import manifest_hash
from cellscribe.modules.delivery.reports.pdf import render_pdf

NO_THRESHOLDS = "no_thresholds"
BUILD_ERROR = "build_error"
logger = logging.getLogger("cellscribe.delivery")


async def _fail(session: AsyncSession, pack_id: UUID, reason: str) -> None:
    await repository.mark_failed(session, pack_id, "build", reason)
    await repository.audit(
        session, "compliance_pack.failed", f"delivery.report:{pack_id}", {"reason": reason}
    )
    await append_event(session, OutboxEvent(EventType.REPORT_READY, "report", str(pack_id)))


async def _freeze(context: JobContext, pack_id: UUID) -> tuple[dict[str, Any], dict[str, Any], str] | None:
    async with context.transaction() as session:
        row = await packs.lock(session, pack_id)
        if row is None or row["status"] != "generating":
            return None
        first, last = row["period_start"], row["period_end"]
        rules = await reads.rules_with_thresholds(session)
        if not rules:
            await _fail(session, pack_id, NO_THRESHOLDS)
            return None
        figures = await reads.collect(session, first, last, rules)
        wanted = sorted({line.cell_id for each in figures for line in each.cells})
        names = await reads.cell_names(session, wanted)
        pack, cover = build_cover([each.result for each in figures], first, last)
        found = await recipients.snapshot(session, row["recipient_list_id"])
        manifest = build_manifest(figures, names, pack, found, cover)
        return dict(row), manifest, label_of(first, last, figures)


async def _finish(session: AsyncSession, pack_id: UUID, manifest: dict[str, Any], label: str) -> None:
    await repository.mark_built(session, pack_id, "built", manifest, manifest_hash(manifest))
    await packs.set_title(session, pack_id, label)
    await repository.audit(session, "compliance_pack.built", f"delivery.report:{pack_id}", {})
    await append_event(session, OutboxEvent(EventType.REPORT_READY, "report", str(pack_id)))


async def compliance_pack(context: JobContext) -> None:
    pack_id = UUID(str(context.payload["report_id"]))
    storage = cast(Storage, context.service(STORAGE_SERVICE))
    try:
        frozen = await _freeze(context, pack_id)
        if frozen is None:
            return
        row, manifest, label = frozen
        theme = str(row["pdf_theme"])
        pdf = await asyncio.to_thread(render_pdf, label, period_text(row), manifest, theme)
        await storage.put(pdf_key(cast(UUID, context.workspace_id), pack_id, theme), pdf, overwrite=True)
        async with context.transaction() as session:
            await _finish(session, pack_id, manifest, label)
    except Exception:
        logger.warning("compliance pack %s could not be built", pack_id)
        async with context.transaction() as session:
            await _fail(session, pack_id, BUILD_ERROR)


# The compliance pack job: freeze the KPIs, cells and cover note, render the PDF, then mark the pack built.
