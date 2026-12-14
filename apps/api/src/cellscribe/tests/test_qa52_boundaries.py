import ast
import re
from pathlib import Path

PACKAGE = Path(__file__).resolve().parents[1]
MODULE = PACKAGE / "modules" / "normalisation"
SOURCES = sorted(MODULE.rglob("*.py"))
ALLOWED = ("cellscribe.core", "cellscribe.integrations", "cellscribe.modules.normalisation")
INTAKE_SERVICE = "cellscribe.modules.intake.service"
TABLE = re.compile(
    r"\b(?:FROM|JOIN|INTO|UPDATE)\s+(intake|net|kpi|core|audit|insight|report|delivery)\.(\w+)"
)
INTAKE_READ_ONLY = {"file", "source", "duplicate"}
INTAKE_OWNED_BY_THE_LOAD = {"load", "reject", "source_health", "source_test", "source_test_reject"}
OWN_SCHEMAS = {"net", "kpi"}
CORE_READS = {"current_workspace_basics", "job_status"}


def imported(path: Path) -> list[str]:
    found: list[str] = []
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.ImportFrom) and node.module:
            found.append(node.module)
        elif isinstance(node, ast.Import):
            found += [each.name for each in node.names]
    return [name for name in found if name.startswith("cellscribe")]


def tables(path: Path) -> list[tuple[str, str, str]]:
    text = path.read_text(encoding="utf-8")
    return [(m.group(0).split()[0], m.group(1), m.group(2)) for m in TABLE.finditer(text)]


def test_qa52_e4_normalisation_imports_only_core_integrations_and_intakes_service() -> None:
    bad = {
        str(path.relative_to(MODULE)): name
        for path in SOURCES
        for name in imported(path)
        if not name.startswith(ALLOWED) and name != INTAKE_SERVICE
    }
    assert bad == {}
    assert any(INTAKE_SERVICE in imported(path) for path in SOURCES)


def test_qa52_e4_sql_names_no_table_of_another_module_beyond_the_recorded_intake_ones() -> None:
    other: set[str] = set()
    for path in SOURCES:
        for _, schema, name in tables(path):
            if schema in OWN_SCHEMAS:
                continue
            if schema == "audit":
                assert name == "event", (path.name, name)
            elif schema == "core":
                assert name in CORE_READS, (path.name, name)
            elif schema == "intake":
                other.add(name)
            else:
                raise AssertionError((path.name, schema, name))
    assert other <= INTAKE_READ_ONLY | INTAKE_OWNED_BY_THE_LOAD, other


def writes_to(tables_named: str) -> list[str]:
    writes = re.compile(rf"\b(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+intake\.(?:{tables_named})\b")
    return [path.name for path in SOURCES if writes.search(path.read_text(encoding="utf-8"))]


def test_qa52_e4_normalisation_never_writes_intakes_file_or_duplicate_tables() -> None:
    assert writes_to("file|duplicate") == []


def test_qa52_j8_normalisation_never_writes_intakes_source_table() -> None:
    assert writes_to("source") == []


# QA for review point 9 and the module boundary: what normalisation imports and which tables its SQL names.
