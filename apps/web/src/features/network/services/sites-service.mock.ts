import { runMock } from "@/lib/mock";
import { variantFor } from "@/lib/mock/controls";

import { checkReader, failSites, SITES_SOURCE } from "../mocks/sites-access";
import { siteGroupsFixture } from "../mocks/sites-groups.fixtures";
import {
  importRejects,
  importResultClean,
  importResultWithErrors,
  SITES_IMPORT_ID,
} from "../mocks/sites-import.fixtures";
import {
  addImported,
  applyCorrection,
  correctAnswers,
  pageOf,
  rowsOf,
} from "../mocks/sites-mock-state";
import {
  SITES_IMPORT_ERRORS,
  SITES_IMPORT_FAILS,
  SITES_MORE_FAILS,
  SITES_NEIGHBOURS_FAIL,
  SITES_SAVE_CONFLICT,
  SITES_SAVE_FAILS,
  SITES_SAVE_RATE_LIMITED,
} from "../mocks/sites-variants";
import type { CellNeighbours } from "../schemas/sites-schema";
import type { SitesService } from "./sites-service";

const variant = () => variantFor(SITES_SOURCE);
let lastImport = importResultClean;

function neighboursOf(workspaceId: string, cellId: number): CellNeighbours {
  if (variant() === SITES_NEIGHBOURS_FAIL) failSites("unavailable");
  const rows = rowsOf(workspaceId);
  const own = rows.find((row) => row.id === cellId);
  if (!own) return failSites("notFound");
  const others = rows.filter((row) => row.id !== cellId);
  const data = others.slice(0, own.neighbour_count).map((row) => ({
    cell: { id: row.id, name: row.name },
    site: row.site?.code ?? null,
    state: "normal" as const,
    handover: null,
  }));
  return { cell_id: cellId, day: "2026-11-17", data, findings: [] };
}

function checkSave() {
  const chosen = variant();
  if (chosen === SITES_SAVE_CONFLICT) failSites("contentChanged");
  if (chosen === SITES_SAVE_FAILS) failSites("unavailable");
  if (chosen === SITES_SAVE_RATE_LIMITED) failSites("rateLimited");
}

function importNow(workspaceId: string, file: File) {
  if (variant() === SITES_IMPORT_FAILS) failSites("unavailable");
  const errors =
    variant() === SITES_IMPORT_ERRORS || file.name.includes("errors");
  lastImport = {
    ...(errors ? importResultWithErrors : importResultClean),
    file_name: file.name,
    size_bytes: file.size,
  };
  addImported(workspaceId);
  return { import: structuredClone(lastImport), job: { id: "2501" } };
}

export const sitesService: SitesService = {
  list: (workspaceId, filters) =>
    runMock(SITES_SOURCE, () => {
      checkReader(workspaceId);
      if (filters.cursor && variant() === SITES_MORE_FAILS) {
        failSites("unavailable");
      }
      return pageOf(workspaceId, filters);
    }),
  groups: () => runMock(SITES_SOURCE, () => structuredClone(siteGroupsFixture)),
  neighbours: (workspaceId, cellId) =>
    runMock(SITES_SOURCE, () => neighboursOf(workspaceId, cellId)),
  correct: (workspaceId, cellId, change, options) =>
    runMock(SITES_SOURCE, () => {
      checkSave();
      const version = Number(options.ifMatch?.replaceAll('"', "") ?? NaN);
      return correctAnswers.run(options.idempotencyKey, change, () =>
        applyCorrection(workspaceId, cellId, version, change),
      );
    }),
  importFile: (workspaceId, file) =>
    runMock(SITES_SOURCE, () => importNow(workspaceId, file)),
  latestImport: () =>
    runMock(SITES_SOURCE, () => ({
      data: [structuredClone(lastImport)],
      next_cursor: null,
      totals: { sites: 319, cells: 959, groups: 5 },
    })),
  rejects: () =>
    runMock(SITES_SOURCE, () => ({
      import_id: SITES_IMPORT_ID,
      file_name: lastImport.file_name,
      total: importRejects.length,
      data: structuredClone(importRejects),
      next_cursor: null,
    })),
};
// The mock J9 service: cells under the network scenario, neighbours from the same rows, a versioned correction, and an import.
