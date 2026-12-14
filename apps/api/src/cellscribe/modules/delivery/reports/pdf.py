import io
from collections.abc import Callable, Mapping
from pathlib import Path
from typing import Any, Protocol

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

FONTS = Path(__file__).parent / "fonts"
REGULAR, BOLD = "Inter", "Inter-Bold"
MAX_PAGES = 200
PALETTES = {
    "light": (colors.Color(1, 1, 1), colors.Color(0.1, 0.12, 0.16), colors.Color(0.9, 0.92, 0.95)),
    "dark": (colors.Color(0.07, 0.09, 0.13), colors.Color(0.92, 0.94, 0.97), colors.Color(0.16, 0.19, 0.25)),
}


class Canvas(Protocol):
    def setFillColor(self, color: object) -> None: ...  # noqa: N802

    def rect(self, *box: float, stroke: int, fill: int) -> None: ...


class TooLargeError(Exception):
    pass


def _register() -> None:
    if REGULAR not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(TTFont(REGULAR, str(FONTS / "Inter-Regular.ttf")))
        pdfmetrics.registerFont(TTFont(BOLD, str(FONTS / "Inter-Bold.ttf")))


def _versus(cell: Mapping[str, Any]) -> str:
    value, normal, unit = cell["value"], cell["normal"], cell["unit"]
    shown = "no data" if value is None else f"{value:g} {unit}"
    return shown if normal is None else f"{shown} (normal {normal:g})"


def _row(row: Mapping[str, Any]) -> list[str]:
    cells = row["cells"]
    impact = cells.get("impact")
    return [
        str(cells["rank"]["value"]),
        f"{cells['cell']['name']} · {cells['cell']['sub']}",
        _versus(cells["value_vs_normal"]),
        "-" if impact is None else f"{impact['value']} {impact['noun']}",
        str(cells["severity"]["value"]),
    ]


def _table(sheet: Mapping[str, Any], palette: tuple[colors.Color, ...]) -> Table:
    head = [column["label"] for column in sheet["columns"]]
    data = [head, *(_row(each) for each in sheet["rows"])]
    table = Table(data, repeatRows=1, colWidths=[10 * mm, 55 * mm, 55 * mm, 30 * mm, 22 * mm])
    table.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, -1), REGULAR),
                ("FONTNAME", (0, 0), (-1, 0), BOLD),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("TEXTCOLOR", (0, 0), (-1, -1), palette[1]),
                ("BACKGROUND", (0, 0), (-1, 0), palette[2]),
                ("LINEBELOW", (0, 0), (-1, -1), 0.25, palette[2]),
            ]
        )
    )
    return table


def _page(theme: str) -> Callable[[Canvas, object], None]:
    background = PALETTES[theme][0]

    def paint(canvas: Canvas, _document: object) -> None:
        canvas.setFillColor(background)
        canvas.rect(0, 0, A4[0], A4[1], stroke=0, fill=1)

    return paint


def _story(
    title: str, period: str, manifest: Mapping[str, Any], palette: tuple[colors.Color, ...]
) -> list[Any]:
    head = ParagraphStyle("head", fontName=BOLD, fontSize=16, leading=20, textColor=palette[1], spaceAfter=6)
    body = ParagraphStyle("body", fontName=REGULAR, fontSize=9, textColor=palette[1], spaceAfter=6)
    counts = manifest["counts"]
    summary = (
        f"{counts['issues']} issues: {counts['critical']} critical, {counts['major']} major, "
        f"{counts['minor']} minor."
    )
    story: list[Any] = [Paragraph(title, head), Paragraph(period, body), Paragraph(summary, body)]
    for sheet in manifest["sheets"]:
        story += [Spacer(1, 6 * mm), Paragraph(sheet["title"], body), _table(sheet, palette)]
    return story


def render_pdf(title: str, period: str, manifest: Mapping[str, Any], theme: str = "light") -> bytes:
    _register()
    palette = PALETTES.get(theme, PALETTES["light"])
    out = io.BytesIO()
    document = SimpleDocTemplate(out, pagesize=A4, title=title, author="CellScribe")
    paint = _page(theme if theme in PALETTES else "light")
    document.build(_story(title, period, manifest, palette), onFirstPage=paint, onLaterPages=paint)
    if document.page > MAX_PAGES:
        raise TooLargeError
    return out.getvalue()


def row_total(manifest: Mapping[str, Any]) -> int:
    return sum(len(each["rows"]) for each in manifest["sheets"])


# The PDF renderer: ReportLab with the Inter fonts, a light or dark page, the summary and one table per day.
