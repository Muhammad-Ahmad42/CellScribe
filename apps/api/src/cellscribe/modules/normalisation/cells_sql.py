from dataclasses import dataclass
from datetime import date
from typing import Literal
from uuid import UUID

from sqlalchemy import Row, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.types import Integer

from cellscribe.modules.normalisation.network_reads import GroupInfo, SiteInfo

CELL_COLUMNS = ("band", "pci", "eci", "nci", "arfcn", "azimuth_deg", "sector")
SELECT = (
    "SELECT c.id, c.name, c.rat, c.band, c.pci, c.eci, c.nci, c.arfcn, c.sector, c.azimuth_deg, "
    "c.first_seen, c.last_seen, c.version, c.site_id, s.code AS site_code, s.lat, s.lon, "
    "(SELECT count(*) FROM net.neighbour n WHERE n.workspace_id = c.workspace_id AND n.cell_id = c.id) "
    "AS neighbours FROM net.cell c LEFT JOIN net.site s ON s.workspace_id = c.workspace_id "
    "AND s.id = c.site_id WHERE c.workspace_id = core.current_workspace()"
)
FILTERS = (
    "AND (CAST(:q AS text) IS NULL OR position(lower(CAST(:q AS text)) IN lower(c.name)) > 0 "
    "OR position(lower(CAST(:q AS text)) IN lower(coalesce(s.code, ''))) > 0) "
    "AND (CAST(:rat AS text) IS NULL OR c.rat = CAST(:rat AS text)) "
    "AND (CAST(:region AS uuid) IS NULL OR EXISTS (SELECT 1 FROM net.group_member m "
    "WHERE m.workspace_id = c.workspace_id AND m.cell_id = c.id AND m.group_id = CAST(:region AS uuid))) "
    "AND (CAST(:cluster AS uuid) IS NULL OR EXISTS (SELECT 1 FROM net.group_member m "
    "WHERE m.workspace_id = c.workspace_id AND m.cell_id = c.id AND m.group_id = CAST(:cluster AS uuid)))"
)
AFTER = "AND (CAST(:after AS text) IS NULL OR c.name > CAST(:after AS text)) ORDER BY c.name LIMIT :limit"
COUNT_HEAD = (
    "SELECT count(*) AS total, count(DISTINCT c.site_id) AS sites, "
    "count(*) FILTER (WHERE c.site_id IS NULL) AS without_site FROM net.cell c "
    "LEFT JOIN net.site s ON s.workspace_id = c.workspace_id AND s.id = c.site_id "
    "WHERE c.workspace_id = core.current_workspace()"
)
PAGE = text(" ".join((SELECT, FILTERS, AFTER)))
ONE = text(" ".join((SELECT, "AND c.id = :id")))
COUNTS = text(" ".join((COUNT_HEAD, FILTERS)))
GROUPS = text(
    "SELECT m.cell_id, g.id, g.name, g.kind FROM net.group_member m JOIN net.cell_group g "
    "ON g.workspace_id = m.workspace_id AND g.id = m.group_id "
    "WHERE m.workspace_id = core.current_workspace() "
    "AND m.cell_id = ANY(:cells) AND g.kind IN ('region', 'cluster')"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))
GROUP_KIND = text(
    "SELECT kind FROM net.cell_group WHERE workspace_id = core.current_workspace() AND id = :id"
)
DROP_MEMBER = text(
    "DELETE FROM net.group_member m USING net.cell_group g WHERE m.workspace_id = core.current_workspace() "
    "AND m.cell_id = :cell AND g.workspace_id = m.workspace_id AND g.id = m.group_id AND g.kind = :kind"
)
ADD_MEMBER = text(
    "INSERT INTO net.group_member (workspace_id, group_id, cell_id) "
    "VALUES (core.current_workspace(), :group, :cell)"
)
UPSERT_SITE = text(
    "INSERT INTO net.site (id, workspace_id, code) VALUES (:id, core.current_workspace(), :code) "
    "ON CONFLICT (workspace_id, code) DO UPDATE SET code = EXCLUDED.code RETURNING id"
)
SET_PLACE = text(
    "UPDATE net.site SET lat = COALESCE(:lat, lat), lon = COALESCE(:lon, lon) "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)


@dataclass(frozen=True)
class PublishedCell:
    id: int
    name: str
    rat: Literal["NR", "LTE", "UMTS", "GSM"]
    band: str | None
    pci: int | None
    eci: int | None
    nci: int | None
    arfcn: int | None
    sector: int | None
    azimuth_deg: int | None
    site: SiteInfo | None
    region: GroupInfo | None
    cluster: GroupInfo | None
    neighbour_count: int
    first_seen: date
    last_seen: date
    version: int


@dataclass(frozen=True)
class CellFilter:
    q: str | None
    rat: str | None
    region: UUID | None
    cluster: UUID | None


@dataclass(frozen=True)
class CellsPage:
    cells: list[PublishedCell]
    total: int
    site_count: int
    without_site: int


def published(r: Row[tuple[object, ...]], groups: dict[tuple[int, str], GroupInfo]) -> PublishedCell:
    site = None if r.site_id is None else SiteInfo(r.site_id, r.site_code, r.lat, r.lon)
    fixed = (r.id, r.name, r.rat, r.band, r.pci, r.eci, r.nci, r.arfcn, r.sector, r.azimuth_deg)
    return PublishedCell(
        *fixed,
        site=site,
        region=groups.get((r.id, "region")),
        cluster=groups.get((r.id, "cluster")),
        neighbour_count=int(r.neighbours),
        first_seen=r.first_seen,
        last_seen=r.last_seen,
        version=int(r.version),
    )


# The SQL and row types behind the cells J9 lists and corrects.
