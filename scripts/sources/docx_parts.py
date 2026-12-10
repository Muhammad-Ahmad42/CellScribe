import xml.etree.ElementTree as ET
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
WP = "{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}"
REL = "{http://schemas.openxmlformats.org/package/2006/relationships}"


@dataclass
class Doc:
    archive: zipfile.ZipFile
    rels: dict
    styles: dict
    ordered: set
    media: Path
    counters: dict = field(default_factory=dict)


def read_xml(archive, name):
    if name not in archive.namelist():
        return None
    return ET.fromstring(archive.read(name))


def style_names(archive):
    root = read_xml(archive, "word/styles.xml")
    names = {}
    if root is None:
        return names
    for style in root.iter(W + "style"):
        name = style.find(W + "name")
        if name is not None:
            names[style.get(W + "styleId")] = name.get(W + "val", "").lower()
    return names


def relationships(archive):
    root = read_xml(archive, "word/_rels/document.xml.rels")
    if root is None:
        return {}
    return {rel.get("Id"): rel.get("Target") for rel in root.iter(REL + "Relationship")}


def ordered_lists(archive):
    root = read_xml(archive, "word/numbering.xml")
    if root is None:
        return set()
    formats = {}
    for abstract in root.iter(W + "abstractNum"):
        level = abstract.find(W + "lvl")
        fmt = level.find(W + "numFmt") if level is not None else None
        formats[abstract.get(W + "abstractNumId")] = fmt.get(W + "val") if fmt is not None else "bullet"
    ordered = set()
    for num in root.iter(W + "num"):
        ref = num.find(W + "abstractNumId")
        if ref is not None and formats.get(ref.get(W + "val")) != "bullet":
            ordered.add(num.get(W + "numId"))
    return ordered


def open_doc(archive, media):
    return Doc(archive, relationships(archive), style_names(archive), ordered_lists(archive), media)


def paragraph_kind(paragraph, doc):
    props = paragraph.find(W + "pPr")
    style, num_id, level = "", None, 0
    if props is None:
        return style, num_id, level
    style_node = props.find(W + "pStyle")
    if style_node is not None:
        style_id = style_node.get(W + "val", "")
        style = doc.styles.get(style_id, style_id.lower())
    num = props.find(W + "numPr")
    if num is not None:
        id_node, level_node = num.find(W + "numId"), num.find(W + "ilvl")
        num_id = id_node.get(W + "val") if id_node is not None else ""
        level = int(level_node.get(W + "val", "0")) if level_node is not None else 0
    return style, num_id, level
# Reads the parts of a Word file the converter needs: styles, links, list types and paragraph kinds.
