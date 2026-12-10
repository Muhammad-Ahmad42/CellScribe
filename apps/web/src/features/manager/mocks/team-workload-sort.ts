import type {
  TeamWorkload,
  WorkloadRow,
  WorkloadSort,
} from "../schemas/team-workload-schema";

type Key = (row: WorkloadRow) => number | string | null;

const KEYS: Readonly<Record<string, Key>> = {
  longest_wait: (row) =>
    row.longest_wait ? Date.parse(row.longest_wait.since) : null,
  person: (row) => row.person?.name ?? null,
  open_issues: (row) => row.open_issues,
  notes: (row) => row.notes_waiting,
  approvals: (row) => row.approvals_waiting,
  turnaround: (row) => row.approval_turnaround_min,
};

function compare(
  a: number | string | null,
  b: number | string | null,
  down: boolean,
) {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  const order = typeof a === "string" ? a.localeCompare(String(b)) : +a - +b;
  return down ? -order : order;
}

export function sortWorkload(
  workload: TeamWorkload,
  sort: WorkloadSort = "-longest_wait",
): TeamWorkload {
  const down = sort.startsWith("-");
  const key = KEYS[down ? sort.slice(1) : sort] ?? KEYS.longest_wait;
  const people = workload.rows.filter((row) => row.kind === "person");
  const rest = workload.rows.filter((row) => row.kind !== "person");
  const flip = sort.endsWith("longest_wait") ? !down : down;
  people.sort((a, b) => compare(key?.(a) ?? null, key?.(b) ?? null, flip));
  return { ...workload, rows: [...people, ...rest] };
}
// Mock only: the API's ordering (H2 §4): one column, "Not assigned" always last, a missing value after the others.
