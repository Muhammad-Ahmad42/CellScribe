import type {
  ChangeCounts,
  ChangePage,
  ChangeRow,
  ChangesFilters,
  ChangesVerdict,
  ChangesWithheld,
} from "../schemas/changes-schema";
import { changesNorth } from "./changes.fixtures";
import { registeredChanges } from "./changes-mock-write";

const PAGE_SIZE = 50;
const WAITING = new Set(["waiting_for_window", "checking"]);

export function verdictOf(row: ChangeRow): ChangesVerdict | null {
  const state = row.verdict_state;
  if (row.status === "cancelled" || state === null) return null;
  return WAITING.has(state) ? "waiting" : (state as ChangesVerdict);
}

export function countsOf(rows: readonly ChangeRow[]): ChangeCounts {
  const counts = {
    all: rows.length,
    waiting: 0,
    pass: 0,
    fail: 0,
    not_enough_data: 0,
  };
  for (const row of rows) {
    const verdict = verdictOf(row);
    if (verdict) counts[verdict] += 1;
  }
  return counts;
}

export type ChangesAccess = Pick<
  ChangePage,
  "allowed_actions" | "withheld_actions"
>;

const WITHHELD: ChangesWithheld = {
  action: "register",
  code: "missing_capability",
  reason: "Engineers register changes",
  required_roles: ["Engineer"],
};

export const accessOf = (mayRegister: boolean): ChangesAccess =>
  mayRegister
    ? { allowed_actions: ["register"], withheld_actions: [] }
    : { allowed_actions: [], withheld_actions: [WITHHELD] };

export function allChanges(noneMatch: boolean): ChangeRow[] {
  const rows = [...registeredChanges(), ...changesNorth];
  return noneMatch
    ? rows.filter((row) => row.verdict_state !== "not_enough_data")
    : rows;
}

export function pageOf(
  rows: readonly ChangeRow[],
  filters: ChangesFilters,
  access: ChangesAccess,
): ChangePage {
  const matching = filters.verdict
    ? rows.filter((row) => verdictOf(row) === filters.verdict)
    : rows;
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  return structuredClone({
    data: matching.slice(from, to),
    next_cursor: to < matching.length ? String(to) : null,
    total: matching.length,
    counts: countsOf(rows),
    ...access,
  });
}
// The mock list of D9 (D9 §6): the changes by verdict, newest first, paged by a numeric cursor, with the chips' counts over them all.
