import asyncio
from collections.abc import Mapping
from typing import Any
from uuid import UUID

from cellscribe.core.problems import ProblemError, ProblemType
from cellscribe.integrations.storage.interface import ObjectExistsError, Storage
from cellscribe.integrations.storage.keys import StorageKey, workspace_key
from cellscribe.modules.delivery.reports.manifest import manifest_hash
from cellscribe.modules.delivery.reports.pdf import TooLargeError, render_pdf, row_total
from cellscribe.modules.delivery.reports.xlsx import render_xlsx

EXPORT_TOO_LARGE = ProblemType("/problems/export-too-large", "Too large to export at once", 422)
MAX_ROWS = 50_000
RENDER_SECONDS = 20


class ChangedReportError(Exception):
    pass


def pdf_key(workspace_id: UUID, report_id: UUID, theme: str) -> StorageKey:
    return workspace_key(workspace_id, "reports", str(report_id), f"report-{theme}.pdf")


def period_text(report: Mapping[str, Any]) -> str:
    first, last = report["period_start"], report["period_end"]
    return first.isoformat() if first == last else f"{first.isoformat()} to {last.isoformat()}"


async def _render(report: Mapping[str, Any], theme: str) -> bytes:
    manifest = report["structure"]
    if row_total(manifest) > MAX_ROWS:
        raise ProblemError(EXPORT_TOO_LARGE)
    work = asyncio.to_thread(render_pdf, str(report["title"]), period_text(report), manifest, theme)
    try:
        return await asyncio.wait_for(work, RENDER_SECONDS)
    except (TimeoutError, TooLargeError) as error:
        raise ProblemError(EXPORT_TOO_LARGE) from error


async def pdf_for(storage: Storage, workspace_id: UUID, report: Mapping[str, Any], theme: str) -> bytes:
    if report["structure"] is None or manifest_hash(report["structure"]) != report["content_hash"]:
        raise ChangedReportError
    key = pdf_key(workspace_id, UUID(str(report["id"])), theme)
    if await storage.exists(key):
        return await storage.get(key)
    data = await _render(report, theme)
    try:
        await storage.put(key, data)
    except ObjectExistsError:
        return await storage.get(key)
    return data


async def xlsx_for(storage: Storage, workspace_id: UUID, report: Mapping[str, Any]) -> bytes:
    if report["structure"] is None or manifest_hash(report["structure"]) != report["content_hash"]:
        raise ChangedReportError
    key = workspace_key(workspace_id, "reports", str(report["id"]), "report.xlsx")
    if await storage.exists(key):
        return await storage.get(key)
    manifest = report["structure"]
    if row_total(manifest) > MAX_ROWS:
        raise ProblemError(EXPORT_TOO_LARGE)
    work = asyncio.to_thread(render_xlsx, str(report["title"]), period_text(report), manifest)
    try:
        data = await asyncio.wait_for(work, RENDER_SECONDS)
    except TimeoutError as error:
        raise ProblemError(EXPORT_TOO_LARGE) from error
    try:
        await storage.put(key, data)
    except ObjectExistsError:
        return await storage.get(key)
    return data


# Report files: cached by report, else rendered from the frozen manifest within the limits.
