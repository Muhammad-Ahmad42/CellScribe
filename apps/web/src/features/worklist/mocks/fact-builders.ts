import type {
  Fact,
  FactLoad,
  FactRow,
  FactRowPage,
} from "../lib/worklist-types";

export const LOAD_17_NOV = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
export const LOAD_REPLACING = "019a8c62-1d2e-7f30-8a41-b5c6d7e8f902";
export const PAGE_SIZE = 25;

const HASH = "3f7a9c2e5b8d1f4a6c0e9b2d7f5a3c8e1b6d4f9a2c7e5b0d8f3a6c1e9b4d7f2a";
const CORRECTED_HASH =
  "9c1e4b7a2d5f8e0a3c6b9d2f5e8a1c4b7d0f3a6e9c2b5d8f1a4c7e0b3d6f9a2c";
const PACKET_HASH =
  "a4c8e2b6d0f4a8c2e6b0d4f8a2c6e0b4d8f2a6c0e4b8d2f6a0c4e8b2d6f0a4c8";

type FileOverrides = Partial<FactLoad["file"]>;

export function fileOf(overrides: FileOverrides = {}): FactLoad["file"] {
  return {
    name: "KPI_NR_17Nov.xlsx",
    sha256: HASH,
    received_at: "2026-11-18T03:12:00Z",
    via: "upload",
    uploaded_by_name: "Muhammad Aziz",
    mailbox_name: null,
    message_id: null,
    retained_until: "2027-02-16T03:12:00Z",
    removed_at: null,
    ...overrides,
  };
}

export const mailFile = (): FactLoad["file"] =>
  fileOf({
    via: "mailbox",
    uploaded_by_name: null,
    mailbox_name: "North operations mailbox",
    message_id: "<20261118031000.4f2a@oss.north.example>",
  });

export function loadOf(overrides: Partial<FactLoad> = {}): FactLoad {
  return {
    id: LOAD_17_NOV,
    state: "current",
    loaded_at: "2026-11-18T03:12:00Z",
    superseded_by: null,
    file: fileOf(),
    ...overrides,
  };
}

export const replacedLoads = (): FactLoad[] => [
  loadOf({ state: "superseded", superseded_by: LOAD_REPLACING }),
  loadOf({
    id: LOAD_REPLACING,
    loaded_at: "2026-11-18T04:50:00Z",
    file: fileOf({
      name: "KPI_NR_17Nov_corrected.xlsx",
      sha256: CORRECTED_HASH,
      received_at: "2026-11-18T04:50:00Z",
    }),
  }),
];

export const packetOf = (): NonNullable<Fact["packet"]> => ({
  id: "019a8c40-6a11-7b22-8c33-9d44ea55f601",
  sha256: PACKET_HASH,
  created_at: "2026-11-18T03:27:00Z",
});

export function rowOf(
  fileRow: number,
  values: FactRow["values"],
  extra: Partial<FactRow> = {},
): FactRow {
  return {
    file_row: fileRow,
    load_id: LOAD_17_NOV,
    values,
    missing: {},
    marks: [],
    ...extra,
  };
}

export function pageOf(
  columns: FactRowPage["columns"],
  data: FactRow[],
  total = data.length,
  extra: Partial<FactRowPage> = {},
): FactRowPage {
  return {
    columns,
    data,
    total,
    next_cursor: null,
    removed_at: null,
    kept_for_days: null,
    ...extra,
  };
}

export function slice(
  rows: FactRowPage,
  cursor: string | null,
  every: readonly FactRow[],
): FactRowPage {
  const from = Number(cursor ?? 0);
  const data = every.slice(from, from + PAGE_SIZE);
  const next = from + PAGE_SIZE;
  const more = next < every.length;
  return { ...rows, data, next_cursor: more ? String(next) : null };
}

export const everyRow = new Map<string, readonly FactRow[]>();

export function withRows(
  fact: Omit<Fact, "rows">,
  columns: FactRowPage["columns"],
  rows: FactRow[],
): Fact {
  everyRow.set(fact.id, rows);
  return { ...fact, rows: slice(pageOf(columns, [], rows.length), null, rows) };
}

export const PSCELL = {
  code: "pscell_change_sr",
  name: "PSCell change success",
  unit: "%",
  agg: "ratio",
  numerator_label: "successes",
  denominator_label: "attempts",
  weight_kpi_name: null,
  approximate: false,
} as const;

export const baseFact: Omit<Fact, "rows"> = {
  id: "kpi_value.Q2hYv7Lk",
  kind: "kpi_value",
  value: 51.5,
  unit: "%",
  missing_reason: null,
  kpi: PSCELL,
  calculation: {
    terms: [
      { value: 5118, label: "successes" },
      { value: 9930, label: "attempts" },
    ],
    result: 51.5,
  },
  scope: {
    cells: [{ id: 4182, name: "NR_0412_2" }],
    cell_count: 1,
    group: null,
    episode: null,
    site: "0412",
  },
  period: {
    grain: "day",
    from: "2026-11-16T21:00:00Z",
    to: "2026-11-17T21:00:00Z",
  },
  coverage: { hours: 24, of: 24, outage_hours: 0 },
  baseline: null,
  alarm: null,
  change: null,
  loads: [loadOf()],
  packet: packetOf(),
};
// Mock only: the pieces fact fixtures share, a file, its load, a replaced pair, a packet, a page of source rows and the 51.5% fact's body.
