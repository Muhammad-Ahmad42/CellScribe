import io
import re
from uuid import UUID

import xlsxwriter

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import FORBIDDEN, ProblemError, ProblemType
from cellscribe.modules.field.web import session_repository, visit_repository
from cellscribe.modules.field.web.schemas_session import FieldSession
from cellscribe.modules.field.web.session_cells import BOOK_OPTIONS, write_cells
from cellscribe.modules.field.web.session_reads import build
from cellscribe.modules.field.web.session_repository import SampleRow

EXPORT_TOO_LARGE = ProblemType("/problems/export-too-large", "Too large to export at once", 422)
MAX_SAMPLES = 50_000
XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
RESULT_HEAD = ["Point", "Test", "Value", "Unit", "Jitter ms", "Time", "Latitude", "Longitude", "Failure"]
SAMPLE_HEAD = ["Time", "Latitude", "Longitude", "Technology", "PCI", "Band", "RSRP dBm", "RSRQ dB", "SINR dB"]
UNSAFE = re.compile(r"[^A-Za-z0-9._-]")


def point_numbers(shown: FieldSession) -> dict[UUID, int]:
    return {point.id: point.number for point in shown.points}


def write_results(book: xlsxwriter.Workbook, shown: FieldSession) -> None:
    results = book.add_worksheet("Points and results")
    write_cells(results, 0, RESULT_HEAD)
    numbers = point_numbers(shown)
    for row, result in enumerate(shown.results, start=1):
        label = "" if result.point_id is None else f"Point {numbers.get(result.point_id, '')}"
        failure = "" if result.failure is None else result.failure.text
        write_cells(
            results,
            row,
            [
                label,
                result.test,
                result.value,
                result.unit,
                result.jitter_ms,
                result.at.isoformat(),
                result.lat,
                result.lon,
                failure,
            ],
        )


def write_samples(book: xlsxwriter.Workbook, samples: list[SampleRow]) -> None:
    sheet = book.add_worksheet("Samples")
    write_cells(sheet, 0, SAMPLE_HEAD)
    for row, sample in enumerate(samples, start=1):
        write_cells(
            sheet,
            row,
            [
                sample.taken_at.isoformat(),
                sample.lat,
                sample.lon,
                sample.tech,
                sample.pci,
                sample.band,
                sample.rsrp,
                sample.rsrq,
                sample.sinr,
            ],
        )


def write_about(book: xlsxwriter.Workbook, shown: FieldSession) -> None:
    about = book.add_worksheet("About")
    facts = [
        ("Site", shown.visit.site.code),
        ("Day", shown.visit.day.isoformat()),
        ("Reason", shown.visit.reason),
        ("Recorded by", shown.recorded_by.name),
        ("Phone", f"{shown.device.model}, {shown.device.os}"),
        ("Samples received", shown.upload.samples_received),
        ("Results received", shown.upload.results_received),
    ]
    for row, (label, value) in enumerate(facts):
        write_cells(about, row, [label, value])


def workbook_bytes(shown: FieldSession, samples: list[SampleRow]) -> bytes:
    buffer = io.BytesIO()
    book = xlsxwriter.Workbook(buffer, BOOK_OPTIONS)
    write_results(book, shown)
    write_samples(book, samples)
    write_about(book, shown)
    book.close()
    return buffer.getvalue()


def file_name(shown: FieldSession) -> str:
    site = UNSAFE.sub("", shown.visit.site.code) or "site"
    return f"cellscribe-session-site-{site}-{shown.visit.day.isoformat()}.xlsx"


async def export_session(context: WorkspaceContext, session_id: UUID) -> tuple[bytes, str]:
    async with context.transaction() as session:
        shown = await build(session, context, session_id)
        if "export" not in shown.allowed_actions:
            raise ProblemError(FORBIDDEN, "This session cannot be exported.")
        if shown.upload.samples_received > MAX_SAMPLES:
            raise ProblemError(EXPORT_TOO_LARGE, "This session has too many readings to export at once.")
        samples = await session_repository.samples(session, session_id, None, MAX_SAMPLES)
        await visit_repository.audit(
            session, "field_session.exported", f"field.session:{session_id}", {"format": "xlsx"}
        )
    return workbook_bytes(shown, samples), file_name(shown)


# K14's Excel export: points and results, readings and an about sheet, with the audit event of an export.
