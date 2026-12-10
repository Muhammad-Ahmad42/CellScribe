import { type AppError, appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

import type { ChangeCreate, ChangeRow } from "../schemas/changes-schema";
import { cellCatalogue } from "./changes-cells.fixtures";
import type { ChangesVariant } from "./changes-variants";

const DAY_MS = 86_400_000;
const kept: ChangeRow[] = [];
const byKey = new Map<string, ChangeRow>();

export const registeredChanges = (): readonly ChangeRow[] => kept;

export const unknownCellProblem = appError("validation", {
  status: 422,
  type: "/problems/validation",
  title: "The change was not registered",
  fields: { "cell_ids.0": ["No cell called NR_9999_1 in this workspace."] },
  codes: { "cell_ids.0": ["unknown_cells"] },
  traceId: "2c4e6a8b0d1f3a5c7e9b1d3f5a7c9e0b",
});

const FAILURES: Partial<Record<ChangesVariant, AppError>> = {
  changesRegisterTimeout: problemFixtures.timeout,
  changesRegisterRateLimited: problemFixtures.rateLimited,
  changesUnknownCell: unknownCellProblem,
};

export function registerRefusal(variant: ChangesVariant | null) {
  return (variant && FAILURES[variant]) ?? null;
}

const iso = (time: number) =>
  new Date(time).toISOString().replace(".000Z", "Z");

function cellsOf(ids: readonly number[]) {
  return ids.flatMap((id) => {
    const found = cellCatalogue.find((cell) => cell.id === id);
    return found ? [{ id, name: found.name }] : [];
  });
}

type Registrant = { id: string; name: string };

export function registerChange(
  key: string,
  body: ChangeCreate,
  by: Registrant,
  now: number,
): ChangeRow {
  const held = byKey.get(key);
  if (held) return structuredClone(held);
  const done = body.done_at ? Date.parse(body.done_at) : null;
  const cells = cellsOf(body.cell_ids);
  const row: ChangeRow = {
    id: `019a9400-${String(kept.length + 1).padStart(4, "0")}-7a00-8b00-0c0d0e0f1a2b`,
    summary: body.summary,
    ticket_ref: body.ticket_ref,
    status: body.status,
    planned_at: body.planned_at,
    done_at: body.done_at,
    window_days: body.window_days,
    after_window_end:
      done === null ? null : iso(done + body.window_days * DAY_MS),
    cell_count: cells.length,
    cells: cells.slice(0, 10),
    target_kpi: null,
    verdict_state: "waiting_for_window",
    accepted: null,
    origin: "workspace",
    email_id: null,
    registered_by: by,
    registered_at: iso(now),
  };
  kept.unshift(row);
  byKey.set(key, row);
  return structuredClone(row);
}
// Mock only: D9's register, kept for the visit and answered once per Idempotency-Key, or refused as the variant asks (D9 §6, §7).
