import type {
  SourceTest,
  TestRejectedRow,
  TestRejectPage,
} from "../schemas/column-map-schema";

export const TEST_ID = "019a8d40-1a2b-7c3d-8e4f-5a6b7c8d9e01";
export const REJECTS_TOTAL = 214;
export const REJECTS_PAGE = 25;
const FIRST_ROW = 418;

const passed: SourceTest = {
  id: TEST_ID,
  draft: true,
  state: "passed",
  step: null,
  started_at: "2026-11-18T03:40:00Z",
  finished_at: "2026-11-18T03:40:20Z",
  file_name: "KPI_NR_17Nov.xlsx",
  columns_found: 16,
  columns_mapped: 16,
  rows_read: 12082,
  rows_rejected: 0,
  cells: 956,
  days: { first: "2026-11-17", last: "2026-11-17" },
  reason: null,
};

const REASONS: readonly TestRejectedRow["reason"][] = [
  {
    code: "unknown_cell",
    text: "The cell isn't in this workspace's cell list",
  },
  { code: "bad_date", text: "The date can't be read" },
  { code: "outside_period", text: "The date is outside the file's period" },
  { code: "repeated_row", text: "The same cell and day appear twice" },
];

const COLUMNS = ["Cell Name", "Date", "Date", "Cell Name"];

export function testRejectedRow(index: number): TestRejectedRow {
  const reason = REASONS[index % REASONS.length] ?? REASONS[0];
  return {
    row: FIRST_ROW + index * 3,
    column: COLUMNS[index % COLUMNS.length] ?? "Date",
    reason: reason
      ? { ...reason }
      : { code: "bad_date", text: "The date can't be read" },
  };
}

export function testRejectsFrom(
  offset: number,
  fileName: string,
): TestRejectPage {
  const end = Math.min(offset + REJECTS_PAGE, REJECTS_TOTAL);
  const data = Array.from({ length: end - offset }, (_, index) =>
    testRejectedRow(offset + index),
  );
  return {
    test_id: TEST_ID,
    file_name: fileName,
    total: REJECTS_TOTAL,
    data,
    next_cursor: end < REJECTS_TOTAL ? String(end) : null,
  };
}

export const mappingTestsFixtures = {
  passed,
  running: {
    ...passed,
    state: "running",
    step: "checking_file",
    finished_at: null,
    rows_read: null,
    rows_rejected: null,
    cells: null,
    days: null,
  },
  problems: { ...passed, state: "problems", rows_rejected: REJECTS_TOTAL },
  failed: {
    ...passed,
    state: "failed",
    rows_read: null,
    rows_rejected: null,
    cells: null,
    days: null,
    reason: {
      code: "no_cell_column",
      text: "No column is mapped to the cell name.",
    },
  },
} satisfies Record<string, SourceTest>;
// Mock only: J8's test results on the last file, passed (12,082 rows, 956 cells), problems (214 rows rejected, paged) and failed.
