import hashlib
import re
import sys
import zipfile
from pathlib import Path

from docx_parts import A, R, W, WP, open_doc, paragraph_kind, read_xml


def run_text(node, keep_breaks):
    parts = []
    for item in node.iter():
        if item.tag == W + "t":
            parts.append(item.text or "")
        elif item.tag in (W + "br", W + "cr"):
            parts.append("\n" if keep_breaks else " ")
        elif item.tag == W + "tab":
            parts.append("    " if keep_breaks else " ")
    return "".join(parts)


def image(run, doc):
    blip = run.find(".//" + A + "blip")
    if blip is None:
        return ""
    target = doc.rels.get(blip.get(R + "embed"), "")
    name = Path(target).name
    doc.media.mkdir(parents=True, exist_ok=True)
    (doc.media / name).write_bytes(doc.archive.read("word/" + target))
    props = run.find(".//" + WP + "docPr")
    label = (props.get("descr") or props.get("title") or name) if props is not None else name
    label = re.sub(r"[\[\]\s]+", " ", label).strip()
    return "![%s](media/%s/%s)" % (label, doc.media.name, name)


def inline(paragraph, doc):
    parts = []
    for child in paragraph:
        if child.tag == W + "hyperlink":
            text = run_text(child, False)
            target = doc.rels.get(child.get(R + "id"))
            parts.append("[%s](%s)" % (text, target) if target else text)
        elif child.tag == W + "r":
            parts.append(image(child, doc) or run_text(child, False))
        else:
            parts.append(run_text(child, False))
    return re.sub(r"[ \t]+", " ", "".join(parts)).strip()


def list_marker(num_id, doc):
    if num_id not in doc.ordered:
        return "-"
    doc.counters[num_id] = doc.counters.get(num_id, 0) + 1
    return "%d." % doc.counters[num_id]


def paragraph_block(paragraph, doc):
    style, num_id, level = paragraph_kind(paragraph, doc)
    if style == "code":
        return "code", run_text(paragraph, True).strip("\n")
    text = inline(paragraph, doc)
    if not text:
        return "text", ""
    heading = re.match(r"heading\s*(\d)", style)
    if heading:
        return "heading", "#" * int(heading.group(1)) + " " + text
    if style == "title":
        return "heading", "# " + text
    if style == "quote":
        return "quote", "> " + text
    if num_id is not None:
        return "list", "  " * level + list_marker(num_id, doc) + " " + text
    return "text", text


def table_markdown(table, doc):
    rows = []
    for row in table.findall(W + "tr"):
        cells = []
        for cell in row.findall(W + "tc"):
            texts = [inline(paragraph, doc) for paragraph in cell.iter(W + "p")]
            cells.append("<br>".join(text for text in texts if text).replace("|", "\\|"))
        rows.append(cells)
    width = max((len(row) for row in rows), default=0)
    if not width:
        return ""
    lines = []
    for index, row in enumerate(rows):
        lines.append("| " + " | ".join(row + [""] * (width - len(row))) + " |")
        if index == 0:
            lines.append("|" + " --- |" * width)
    return "\n".join(lines)


def blocks(body, doc):
    items = []
    for child in body:
        if child.tag == W + "p":
            kind, text = paragraph_block(child, doc)
        elif child.tag == W + "tbl":
            kind, text = "table", table_markdown(child, doc)
        else:
            continue
        if not text:
            continue
        if items and kind == "code" and items[-1][0] == "code":
            items[-1] = ("code", items[-1][1] + "\n\n" + text)
        else:
            items.append((kind, text))
    return items


def join_blocks(items):
    parts = []
    previous = None
    for kind, text in items:
        if kind == "code":
            text = "```\n" + text + "\n```"
        separator = "\n" if kind == "list" and previous == "list" else "\n\n"
        parts.append((separator if parts else "") + text)
        previous = kind
    return "".join(parts) + "\n"


def slugify(name):
    text = name.split("—")[-1].replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def convert(source, out_dir):
    slug = slugify(source.stem)
    with zipfile.ZipFile(source) as archive:
        doc = open_doc(archive, out_dir / "media" / slug)
        body = read_xml(archive, "word/document.xml").find(W + "body")
        text = join_blocks(blocks(body, doc))
    digest = hashlib.sha256(source.read_bytes()).hexdigest()[:16]
    note = "> Converted from `%s` (sha256 `%s…`) by `scripts/sources/docx_to_markdown.py`. " % (source.name, digest)
    target = out_dir / (slug + ".md")
    target.write_text(note + "Do not edit by hand; run the script again.\n\n" + text, encoding="utf-8")
    return target, text.count("\n") + 3


def main():
    source_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    for source in sorted(source_dir.glob("*.docx")):
        target, lines = convert(source, out_dir)
        print("%s -> %s (%d lines)" % (source.name, target, lines))


if __name__ == "__main__":
    main()
# Converts every Word source document in a folder to Markdown, keeping links, code blocks and diagrams.
