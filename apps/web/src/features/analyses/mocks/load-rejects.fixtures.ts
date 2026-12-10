import type { RejectedRow, RejectPage } from "../schemas/load-health-schema";

const FAILED_ID = "019a8c64-3f40-7b52-8c63-d7e8f9a0b124";
export const REJECT_TOTAL = 214;
export const REJECT_PAGE = 25;
const FIRST_ROW = 418;

const REASONS: readonly RejectedRow["reason"][] = [
  {
    code: "unknown_cell",
    text: "The cell isn't in this workspace's cell list",
  },
  { code: "bad_date", text: "The date can't be read" },
  { code: "outside_period", text: "The date is outside the file's period" },
  { code: "repeated_row", text: "The same cell and day appear twice" },
];

const COLUMNS = ["DL throughput", "Date", "Cell", "RRC setup success"];

const DEFAULT_REASON = {
  code: "bad_date",
  text: "The date can't be read",
} as const;

export function rejectedRow(index: number): RejectedRow {
  const reason = REASONS[index % REASONS.length] ?? DEFAULT_REASON;
  return {
    row: FIRST_ROW + index,
    column: COLUMNS[index % COLUMNS.length] ?? "Date",
    reason: { ...reason },
  };
}

const ALL = Array.from({ length: REJECT_TOTAL }, (_, index) =>
  rejectedRow(index),
);

export function rejectsFrom(offset: number, limit: number): RejectPage {
  const end = Math.min(offset + limit, REJECT_TOTAL);
  return {
    load_id: FAILED_ID,
    file_name: "KPI_NR_17Nov-bad-rows.xlsx",
    total: REJECT_TOTAL,
    data: ALL.slice(offset, end),
    next_cursor: end < REJECT_TOTAL ? String(end) : null,
  };
}

export const failedRejects: RejectPage = rejectsFrom(0, REJECT_PAGE);
// The rejected rows of the failed load, 214 in all in row order, made by a fixed rule so each page is the same on every run (E4 §6).
