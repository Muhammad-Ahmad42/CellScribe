import asyncio
import logging
from typing import cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.jobs.audit_kinds import STORAGE_SERVICE
from cellscribe.core.jobs.context import JobContext
from cellscribe.integrations.storage.interface import Storage
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports.analysis_reads import day_runs
from cellscribe.modules.delivery.reports.files import pdf_key, period_text
from cellscribe.modules.delivery.reports.manifest import build_manifest, manifest_hash
from cellscribe.modules.delivery.reports.pdf import render_pdf
from cellscribe.modules.delivery.reports.subject import SUBJECT
from cellscribe.modules.delivery.sending.report_queue import queue_report, usable_list
from cellscribe.modules.workflow import service as workflow

NOTIFY = "notify"
NO_ANALYSIS = "no_analysis"
BUILD_ERROR = "build_error"
logger = logging.getLogger("cellscribe.delivery")


async def _fail(session: AsyncSession, report_id: UUID, reason: str) -> None:
    await repository.mark_failed(session, report_id, "build", reason)
    await repository.audit(session, "report.failed", f"delivery.report:{report_id}", {"stage": "build"})
    await repository.enqueue(session, NOTIFY, {"report_id": str(report_id)}, f"notify:report:{report_id}")


async def _store(
    storage: Storage, workspace: UUID, report_id: UUID, report: dict[str, object], pdf: bytes
) -> None:
    key = pdf_key(workspace, report_id, str(report["pdf_theme"]))
    await storage.put(key, pdf, overwrite=True)


async def _freeze(context: JobContext, report_id: UUID) -> tuple[dict[str, object], dict[str, object]] | None:
    async with context.transaction() as session:
        report = await repository.lock_report(session, report_id)
        if report is None or report["status"] != "generating":
            return None
        runs = await day_runs(session, report["period_start"], report["period_end"])
        if not runs:
            await _fail(session, report_id, NO_ANALYSIS)
            return None
        return dict(report), await build_manifest(session, runs, report["scope"])


async def _finish(session: AsyncSession, report_id: UUID, manifest: dict[str, object]) -> None:
    policy = await repository.policy(session)
    row = await repository.get_report(session, report_id)
    listed = row is not None and await usable_list(session, row["recipient_list_id"])
    holds = policy is not None and bool(policy["reviewer_first"]) and listed
    digest = manifest_hash(manifest)
    status = "waiting_for_approval" if holds else "built"
    await repository.mark_built(session, report_id, status, manifest, digest)
    await repository.audit(session, "report.built", f"delivery.report:{report_id}", {"held": holds})
    await append_event(session, OutboxEvent(EventType.REPORT_READY, "report", str(report_id)))
    if holds:
        approval_id, _ = await workflow.request_approval(session, SUBJECT, report_id, digest, None)
        detail = {"subject_type": SUBJECT, "subject_id": str(report_id)}
        await repository.audit(session, "approval.requested", f"approval:{approval_id}", detail)
        await repository.enqueue(
            session, NOTIFY, {"approval_id": str(approval_id)}, f"approval_requested:{approval_id}"
        )
        return
    await queue_report(session, report_id)


async def report(context: JobContext) -> None:
    report_id = UUID(str(context.payload["report_id"]))
    workspace = cast(UUID, context.workspace_id)
    storage = cast(Storage, context.service(STORAGE_SERVICE))
    try:
        frozen = await _freeze(context, report_id)
        if frozen is None:
            return
        row, manifest = frozen
        pdf = await asyncio.to_thread(
            render_pdf, str(row["title"]), period_text(row), manifest, str(row["pdf_theme"])
        )
        await _store(storage, workspace, report_id, row, pdf)
        async with context.transaction() as session:
            await _finish(session, report_id, manifest)
    except Exception:
        logger.warning("report %s could not be built", report_id)
        async with context.transaction() as session:
            await _fail(session, report_id, BUILD_ERROR)


# The report job: freeze the manifest from analysis, render and store the PDF, then hand over to sending.
