import type { FactRowPage } from "../lib/worklist-types";
import {
  baseFact,
  loadOf,
  mailFile,
  PSCELL,
  rowOf,
  withRows,
} from "./fact-builders";

const DAY_COLUMNS: FactRowPage["columns"] = [
  { key: "cell", unit: null, numeric: false },
  { key: "day", unit: null, numeric: false },
  { key: "pscell_change_sr", unit: "%", numeric: true },
  { key: "successes", unit: "count", numeric: true },
  { key: "attempts", unit: "count", numeric: true },
];

const pscell17Nov = withRows(baseFact, DAY_COLUMNS, [
  rowOf(2417, {
    cell: "NR_0412_2",
    day: "2026-11-17",
    pscell_change_sr: 51.5,
    successes: 5118,
    attempts: 9930,
  }),
]);

const normalDays = Array.from({ length: 56 }, (_, index) => {
  const day = new Date(Date.UTC(2026, 10, 16 - index));
  const used = index === 11 || index === 40 ? "outage" : "yes";
  return rowOf(2400 - index, {
    day: day.toISOString().slice(0, 10),
    pscell_change_sr: 74.5 + ((index * 7) % 5) / 10,
    file: "kpi_daily.csv",
    used,
  });
});

const normalNr04122 = withRows(
  {
    ...baseFact,
    id: "baseline.Lm3Rt8Wq",
    kind: "baseline",
    value: 74.5,
    calculation: null,
    coverage: null,
    baseline: {
      window_days: 56,
      days_used: 54,
      window_end: "2026-11-16",
      p10: 71.8,
      p90: 77.2,
    },
    period: {
      grain: "range",
      from: "2026-09-20T21:00:00Z",
      to: "2026-11-16T21:00:00Z",
    },
    packet: null,
  },
  [
    { key: "day", unit: null, numeric: false },
    { key: "pscell_change_sr", unit: "%", numeric: true },
    { key: "file", unit: null, numeric: false },
    { key: "used", unit: null, numeric: false },
  ],
  normalDays,
);

const availabilityNorthWeek46 = withRows(
  {
    ...baseFact,
    id: "aggregate.Wk46Av99",
    kind: "aggregate",
    value: 99.31,
    kpi: {
      ...PSCELL,
      code: "availability",
      name: "Availability",
      numerator_label: "available time",
      denominator_label: "period time",
    },
    calculation: null,
    scope: {
      cells: [],
      cell_count: 956,
      group: {
        id: "019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e01",
        name: "North region",
      },
      episode: null,
      site: null,
    },
    period: {
      grain: "range",
      from: "2026-11-08T21:00:00Z",
      to: "2026-11-15T21:00:00Z",
    },
    coverage: { hours: 168, of: 168, outage_hours: 0 },
    loads: [loadOf({ file: mailFile() })],
  },
  [
    { key: "cell", unit: null, numeric: false },
    { key: "day", unit: null, numeric: false },
    { key: "availability", unit: "%", numeric: true },
  ],
  [rowOf(174, { cell: "NR_0174_1", day: "2026-11-09", availability: 99.31 })],
);

export const baseFacts = {
  pscell17Nov,
  normalNr04122,
  availabilityNorthWeek46,
};
// Mock only: the facts behind D4's figures, F5's and E6's: the 51.5% of the Cards board, a normal and a week's availability.
