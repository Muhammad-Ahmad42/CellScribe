import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  CellCorrection,
  CellFilters,
  CellPage,
  CellRow,
} from "../schemas/sites-schema";
import { actionsFor, failSites, SITES_SOURCE } from "./sites-access";
import { siteGroupsFixture } from "./sites-groups.fixtures";
import { importedCells } from "./sites-import.fixtures";
import { topologyLong } from "./sites-long.fixtures";
import {
  topologyNoIdentity,
  topologyNoSite,
  topologySample,
} from "./sites.fixtures";
import { SITES_LONG, SITES_NO_IDENTITY } from "./sites-variants";

const held = new Map<string, CellRow[]>();
export const correctAnswers = createMockIdempotency<CellRow>();

export function resetSitesMock() {
  held.clear();
  correctAnswers.reset();
}

function startingRows(): CellRow[] {
  const scenario = scenarioFor(SITES_SOURCE);
  if (scenario === "empty") return [];
  if (scenario === "partial") return topologyNoSite;
  const variant = variantFor(SITES_SOURCE);
  if (variant === SITES_LONG) return topologyLong();
  if (variant === SITES_NO_IDENTITY) return topologyNoIdentity;
  return topologySample;
}

const keyOf = (workspaceId: string) =>
  `${workspaceId}:${scenarioFor(SITES_SOURCE)}:${variantFor(SITES_SOURCE) ?? ""}`;

export function rowsOf(workspaceId: string): CellRow[] {
  const key = keyOf(workspaceId);
  const rows = held.get(key) ?? structuredClone(startingRows());
  held.set(key, rows);
  return rows;
}

function matches(row: CellRow, filters: CellFilters): boolean {
  const q = filters.q?.trim().toLowerCase();
  if (q && !`${row.name} ${row.site?.code ?? ""}`.toLowerCase().includes(q)) {
    return false;
  }
  if (filters.rat && row.rat !== filters.rat) return false;
  if (filters.region && row.region?.id !== filters.region) return false;
  return !filters.cluster || row.cluster?.id === filters.cluster;
}

export function pageOf(workspaceId: string, filters: CellFilters): CellPage {
  const found = rowsOf(workspaceId)
    .filter((row) => matches(row, filters))
    .sort((a, b) => a.name.localeCompare(b.name));
  const start = filters.cursor ? Number(filters.cursor) : 0;
  const end = start + filters.limit;
  const sites = new Set(
    found.flatMap((row) => (row.site ? [row.site.code] : [])),
  );
  return {
    data: structuredClone(found.slice(start, end)),
    next_cursor: end < found.length ? String(end) : null,
    total: found.length,
    site_count: sites.size,
    without_site: found.filter((row) => row.site === null).length,
    ...actionsFor(workspaceId),
  };
}

const groupOf = (id: string | null | undefined) =>
  id ? (siteGroupsFixture.find((group) => group.id === id) ?? null) : null;

const refOf = (id: string | null | undefined) => {
  const group = groupOf(id);
  return group ? { id: group.id, name: group.name, kind: group.kind } : null;
};

function placed(row: CellRow, change: CellCorrection): CellRow["site"] {
  const code = change.site_code ?? row.site?.code;
  if (!code) return null;
  const moved = code !== row.site?.code;
  return {
    id: moved
      ? `019a6f47-3d4e-7f5a-8b6c-7d8e9f0a${code.padStart(4, "0").slice(-4)}`
      : (row.site?.id ?? ""),
    code,
    lat: change.latitude ?? (moved ? null : (row.site?.lat ?? null)),
    lon: change.longitude ?? (moved ? null : (row.site?.lon ?? null)),
  };
}

export function applyCorrection(
  workspaceId: string,
  cellId: number,
  version: number,
  change: CellCorrection,
): CellRow {
  const rows = rowsOf(workspaceId);
  const index = rows.findIndex((row) => row.id === cellId);
  const row = rows[index];
  if (!row) return failSites("notFound");
  if (row.version !== version) failSites("contentChanged");
  const { site_code, latitude, longitude, region_id, cluster_id, ...plain } =
    change;
  const next: CellRow = {
    ...row,
    ...plain,
    site: placed(row, { site_code, latitude, longitude }),
    region: region_id === undefined ? row.region : refOf(region_id),
    cluster: cluster_id === undefined ? row.cluster : refOf(cluster_id),
    version: row.version + 1,
  };
  rows[index] = next;
  return structuredClone(next);
}

export function addImported(workspaceId: string) {
  const rows = rowsOf(workspaceId);
  for (const cell of importedCells) {
    if (!rows.some((row) => row.id === cell.id))
      rows.push(structuredClone(cell));
  }
}
// Mock only: J9's cells per workspace and scenario, searched, filtered and paged by name, corrected against their version, and imported.
