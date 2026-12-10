import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  ColumnMap,
  ColumnMapUpdate,
  MappedColumn,
} from "../schemas/column-map-schema";
import type {
  KpiFormula,
  KpiFormulaPage,
  KpiFormulaUpdate,
} from "../schemas/kpi-formula-schema";
import { kpisForRole, mapForRole } from "./column-map-mock-access";
import { columnMapsFixtures as maps } from "./column-maps.fixtures";
import { fileFormatsKpisFixtures as kpis } from "./file-formats-kpis.fixtures";
import { UPLOADS_SOURCE } from "./file-formats-sources.fixtures";

const storedMaps = new Map<string, ColumnMap>();
const storedKpis = new Map<string, KpiFormulaPage>();
const conflicted = new Set<string>();
const mapKeys = createMockIdempotency<ColumnMap>();
const kpiKeys = createMockIdempotency<KpiFormula>();

export function resetColumnMapMocks() {
  for (const each of [storedMaps, storedKpis, conflicted]) each.clear();
  mapKeys.reset();
  kpiKeys.reset();
}

function fixtureMap(sourceId: string, variant: string | null): ColumnMap {
  if (sourceId === UPLOADS_SOURCE) return maps.noFileYet;
  if (variant === "fileFormatsUnmapped") return maps.unmappedColumns;
  if (variant === "fileFormatsNotRecognised") return maps.formatNotRecognised;
  if (variant === "fileFormatsRateWithoutCounters") {
    return maps.rateWithoutCounters;
  }
  return maps.huaweiNrDaily;
}

const mapKey = (sourceId: string, variant: string | null) =>
  `${sourceId}|${variant ?? ""}`;

function heldMap(sourceId: string, variant: string | null): ColumnMap {
  const held = storedMaps.get(mapKey(sourceId, variant));
  return structuredClone(held ?? fixtureMap(sourceId, variant));
}

export function mockColumnMap(sourceId: string, variant: string | null) {
  return { ...mapForRole(heldMap(sourceId, variant)), source_id: sourceId };
}

export const contentChanged = () =>
  appError("conflict", {
    status: 412,
    title: "The content changed",
    traceId: "5e7a9c1b3d5f7a9c1e3b5d7f9a1c3e5b",
    safeToRetry: false,
  });

const SAVE_FAILURES = {
  fileFormatsSaveFails: problemFixtures.unavailable,
  fileFormatsSaveRateLimited: problemFixtures.rateLimited,
  fileFormatsSaveForbidden: problemFixtures.forbidden,
} as const;

export function saveFailureFor(variant: string | null) {
  const found = Object.entries(SAVE_FAILURES).find(([key]) => key === variant);
  return found ? structuredClone(found[1]) : null;
}

const invalidRow = () =>
  appError("validation", {
    status: 422,
    title: "The request is not valid",
    fields: { "/columns/2/target": ["This column's values aren't numbers."] },
  });

function savedColumn(
  column: MappedColumn,
  sent: ColumnMapUpdate["columns"][number] | undefined,
): MappedColumn {
  const target = sent ? sent.target : column.target;
  const state = !target
    ? "not_mapped"
    : target.kind === "ignored"
      ? "ignored"
      : column.state === "not_in_file"
        ? "not_in_file"
        : "mapped";
  return { ...column, target, state };
}

function conflictOnce(key: string, current: ColumnMap) {
  if (conflicted.has(key)) return;
  conflicted.add(key);
  storedMaps.set(key, { ...current, version: current.version + 1 });
  throw contentChanged();
}

export function saveMockColumnMap(
  sourceId: string,
  variant: string | null,
  request: { key: string; ifMatch: string | null; body: ColumnMapUpdate },
): ColumnMap {
  const { key, ifMatch, body } = request;
  return mapKeys.run(key, body, () => {
    const failure = saveFailureFor(variant);
    if (failure) throw failure;
    if (variant === "fileFormatsSaveInvalid") throw invalidRow();
    const stored = mapKey(sourceId, variant);
    const current = heldMap(sourceId, variant);
    if (variant === "fileFormatsSaveConflict") conflictOnce(stored, current);
    if (ifMatch !== `"${current.version}"`) throw contentChanged();
    const columns = current.columns.map((column) =>
      savedColumn(
        column,
        body.columns.find((each) => each.header === column.header),
      ),
    );
    const failed = current.last_file?.state === "failed";
    const next: ColumnMap = {
      ...current,
      version: current.version + 1,
      saved_at: "2026-11-18T05:40:00Z",
      columns,
      allowed_actions: failed
        ? ["save", "test", "load_again"]
        : current.allowed_actions,
    };
    storedMaps.set(stored, next);
    return mockColumnMap(sourceId, variant);
  });
}

export function mockKpis(variant: string | null): KpiFormulaPage {
  const page =
    storedKpis.get(variant ?? "") ??
    (variant === "fileFormatsRateWithoutCounters"
      ? kpis.rateWithoutCounters
      : kpis.exportKpis);
  return kpisForRole(structuredClone(page));
}

export function saveMockKpi(
  slot: number,
  variant: string | null,
  request: { key: string; body: KpiFormulaUpdate },
): KpiFormula {
  return kpiKeys.run(request.key, request.body, () => {
    if (variant === "fileFormatsSavePartial")
      throw structuredClone(problemFixtures.unavailable);
    const failure = saveFailureFor(variant);
    if (failure) throw failure;
    const page = mockKpis(variant);
    const data = page.data.map((kpi) =>
      kpi.slot === slot
        ? { ...kpi, ...request.body, version: kpi.version + 1 }
        : kpi,
    );
    storedKpis.set(variant ?? "", { ...page, data });
    const saved = data.find((kpi) => kpi.slot === slot);
    if (!saved)
      throw appError("not_found", { status: 404, title: "Not found" });
    return structuredClone(saved);
  });
}
// Mock only: J8's stored maps and KPIs per variant, a save that raises the version, a conflict once, and the forced save failures.
