import { now } from "@/lib/clock";
import { appError, NETWORK_TITLE } from "@/lib/errors";
import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  TopologyImport,
  TopologyImportAccepted,
  TopologyImportPage,
  TopologyRejectPage,
} from "../schemas/data-sources-import-schema";
import { failSources, SOURCES_SOURCE } from "./data-sources-access";
import {
  BAD_ROWS_MARK,
  topologyImportsFixtures as fixtures,
} from "./data-sources-imports.fixtures";
import {
  SOURCES_IMPORT_FAILS,
  SOURCES_UPLOAD_DROPS,
  SOURCES_WITH_REJECTS,
} from "./data-sources-variants";

export const REJECTS_PAGE = 3;
const stored = new Map<string, TopologyImport>();
let dropped = false;
export const siteAnswers = createMockIdempotency<TopologyImportAccepted>();

export function resetMockImports() {
  stored.clear();
  siteAnswers.reset();
  dropped = false;
}

export function mockImportPage(workspaceId: string): TopologyImportPage {
  const variant = variantFor(SOURCES_SOURCE);
  if (variant === SOURCES_IMPORT_FAILS) failSources("unavailable");
  const held = stored.get(workspaceId);
  if (held) return { ...fixtures.lastImport, data: [structuredClone(held)] };
  if (scenarioFor(SOURCES_SOURCE) === "empty") return fixtures.none;
  if (variant === SOURCES_WITH_REJECTS) return fixtures.withRejects;
  return structuredClone(fixtures.lastImport);
}

export function mockRejectPage(
  importId: string,
  cursor: string | null,
): TopologyRejectPage {
  const start = cursor ? Number(cursor) : 0;
  const end = start + REJECTS_PAGE;
  const rows = fixtures.rejects;
  return {
    import_id: importId,
    file_name: fixtures.rejected.file_name,
    total: rows.length,
    data: rows.slice(start, end),
    next_cursor: end < rows.length ? String(end) : null,
  };
}

export function dropsNow(step: number): boolean {
  if (variantFor(SOURCES_SOURCE) !== SOURCES_UPLOAD_DROPS || dropped)
    return false;
  if (step < 2) return false;
  dropped = true;
  return true;
}

export const droppedConnection = () =>
  appError("unavailable", {
    title: NETWORK_TITLE,
    cause: "network",
    safeToRetry: true,
  });

export function importMockFile(
  workspaceId: string,
  file: File,
): TopologyImport {
  const bad = file.name.includes(BAD_ROWS_MARK);
  const base = bad ? fixtures.rejected : fixtures.imported;
  const at = new Date(now()).toISOString();
  const made: TopologyImport = {
    ...base,
    file_name: file.name,
    size_bytes: file.size,
    started_at: at,
    finished_at: at,
  };
  stored.set(workspaceId, made);
  return structuredClone(made);
}
// Mock only: J7's site imports per workspace, the read failing alone, rejected rows three to a page, and a connection that drops once.
