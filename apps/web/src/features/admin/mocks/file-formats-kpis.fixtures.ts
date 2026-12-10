import type { KpiFormula, KpiFormulaPage } from "../schemas/kpi-formula-schema";

const kpi = (
  slot: number,
  code: string,
  name: string,
  parts: Partial<KpiFormula>,
): KpiFormula => ({
  slot,
  code,
  name,
  unit: "%",
  better: "higher",
  agg: "ratio",
  weight_slot: null,
  has_counters: true,
  target: null,
  alarm_at: null,
  version: 2,
  ...parts,
});

const EXPORT_KPIS: KpiFormula[] = [
  kpi(1, "cell_availability", "Cell availability", {
    agg: "availability",
    has_counters: false,
    target: 99.5,
    alarm_at: 98,
  }),
  kpi(2, "rrc_setup_sr", "RRC setup success", { target: 99, alarm_at: 97 }),
  kpi(3, "call_drop_rate", "Call drop rate", {
    better: "lower",
    target: 1,
    alarm_at: 2,
  }),
  kpi(4, "pscell_change_sr", "PSCell change success", {
    target: 90,
    alarm_at: 70,
  }),
  kpi(5, "sgnb_addition_sr", "SgNB addition success", { target: 95 }),
  kpi(6, "dl_throughput", "DL throughput", {
    unit: "Mbps",
    agg: "mean",
    has_counters: false,
  }),
];

const DATA_TRAFFIC = kpi(7, "data_traffic", "Data traffic", {
  unit: "GB",
  agg: "sum",
  has_counters: false,
});

const page = (data: KpiFormula[]): KpiFormulaPage => ({
  data,
  next_cursor: null,
  withheld_actions: [],
});

export const fileFormatsKpisFixtures = {
  exportKpis: page(EXPORT_KPIS),
  rateWithoutCounters: page([
    ...EXPORT_KPIS.map((each) =>
      each.slot === 5 ? { ...each, has_counters: false, weight_slot: 7 } : each,
    ),
    DATA_TRAFFIC,
  ]),
} satisfies Record<string, KpiFormulaPage>;
// Mock only: the KPI catalogue J8's formulas show, the export's KPIs, and a variant adding "Data traffic" to weight a rate.
