import type { Fact } from "../lib/worklist-types";
import {
  baseFact,
  fileOf,
  loadOf,
  PSCELL,
  replacedLoads,
  rowOf,
  withRows,
} from "./fact-builders";
import { baseFacts } from "./facts.fixtures";

const episodeCells = Array.from({ length: 22 }, (_, index) =>
  rowOf(14200 + index, {
    cell: `NR_04${String(10 + index)}_1`,
    pscell_change_sr: 52 + index / 2,
    normal: 74.5,
  }),
);

const episodeCells17Nov = withRows(
  {
    ...baseFact,
    id: "count.Np5Xc1Ve",
    kind: "count",
    value: 22,
    unit: "cells",
    calculation: null,
    coverage: null,
    scope: {
      cells: [],
      cell_count: 22,
      group: null,
      episode: { id: "019a8c37-1a2b-7c3d-8e4f-5a6b7c8d9e02", name: "R-12" },
      site: null,
    },
  },
  [
    { key: "cell", unit: null, numeric: false },
    { key: "pscell_change_sr", unit: "%", numeric: true },
    { key: "normal", unit: "%", numeric: true },
  ],
  episodeCells,
);

const alarm0412 = withRows(
  {
    ...baseFact,
    id: "alarm.Ht6Bd2Ka",
    kind: "alarm",
    value: null,
    unit: null,
    kpi: null,
    calculation: null,
    coverage: null,
    alarm: {
      name: "X2 link alarm",
      site: "0412",
      raised_at: "2026-11-16T22:14:00Z",
      cleared_at: null,
    },
  },
  [
    { key: "site", unit: null, numeric: false },
    { key: "alarm", unit: null, numeric: false },
    { key: "raised", unit: null, numeric: false },
    { key: "cleared", unit: null, numeric: false },
  ],
  [
    rowOf(233, {
      site: "0412",
      alarm: "X2 link alarm",
      raised: "2026-11-16T22:14:00Z",
      cleared: null,
    }),
  ],
);

const changeChg2291: Fact = {
  ...baseFact,
  id: "change.Chg2291",
  kind: "change",
  value: null,
  unit: null,
  kpi: null,
  calculation: null,
  coverage: null,
  loads: [],
  packet: null,
  rows: null,
  change: {
    id: "CHG-2291",
    title: "Tilt change on 12 cells",
    registered_at: "2026-11-14T09:30:00Z",
  },
};

const { pscell17Nov } = baseFacts;
const named = (id: string, over: Partial<Fact>): Fact => ({
  ...pscell17Nov,
  id,
  ...over,
});

export const moreFacts = {
  episodeCells17Nov,
  alarm0412,
  changeChg2291,
  partialDay: named("kpi_value.Pd21Of24", {
    coverage: { hours: 21, of: 24, outage_hours: 3 },
  }),
  approximate: named("kpi_value.Ap0614Ho", {
    kpi: {
      ...PSCELL,
      name: "Handover success",
      numerator_label: null,
      denominator_label: null,
      weight_kpi_name: "Data traffic",
      approximate: true,
    },
    calculation: null,
  }),
  missingValue: named("kpi_value.Mi0533Av", {
    value: null,
    missing_reason: { code: "zero_division", text: "/0 in the source" },
    calculation: null,
  }),
  replaced: named("kpi_value.Rp17Nov2", { loads: replacedLoads() }),
  fileRemoved: named("kpi_value.Fr12Aug0", {
    loads: [
      loadOf({
        file: fileOf({
          retained_until: null,
          removed_at: "2026-11-10T00:00:00Z",
        }),
      }),
    ],
  }),
  rowsRemoved: named("kpi_value.Rr09Oct5", {
    rows: {
      columns: pscell17Nov.rows?.columns ?? [],
      data: [],
      total: 24,
      next_cursor: null,
      removed_at: "2026-11-09T00:00:00Z",
      kept_for_days: 395,
    },
  }),
};

export const GONE_ID = "kpi_value.Gone0001";
export const GONE_AT = "2026-11-10T00:00:00Z";
// Mock only: O5's other facts: a count, an alarm, a change, and partial, approximate, missing, replaced and removed forms.
