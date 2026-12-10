import type { CellKpi, CellKpiPage } from "../lib/cell-page-types";

type Normal = { median: number; spread: number };

const kpi = (
  slot: number,
  code: string,
  name: string,
  unit: string,
  better: CellKpi["better"] = "higher",
): CellKpi => ({ slot, code, name, unit, better });

export const kpisNr: CellKpiPage = {
  data: [
    kpi(1, "pscell_change_sr", "PSCell change success", "%"),
    kpi(2, "sgnb_add_sr", "SgNB addition success", "%"),
    kpi(3, "dl_throughput", "Downlink throughput", "Mbps"),
    kpi(4, "rrc_setup_sr", "RRC setup success", "%"),
    kpi(5, "call_drop_rate", "Call drop rate", "%", "lower"),
    kpi(6, "ho_sr", "Handover success", "%"),
    kpi(7, "availability", "Availability", "%"),
  ],
  next_cursor: null,
};

export const KPI_NORMALS: Readonly<Record<string, Normal>> = {
  pscell_change_sr: { median: 74.5, spread: 2.7 },
  sgnb_add_sr: { median: 97.6, spread: 0.8 },
  dl_throughput: { median: 61, spread: 5 },
  rrc_setup_sr: { median: 99.2, spread: 0.4 },
  call_drop_rate: { median: 0.6, spread: 0.2 },
  ho_sr: { median: 98.9, spread: 0.6 },
  availability: { median: 99.9, spread: 0.2 },
};

export const unitOf = (code: string) =>
  kpisNr.data.find((each) => each.code === code)?.unit ?? "%";
// D5's KPI options (GET /kpis, D5 §6): the export's seven KPIs, and the normal each one's fixture series runs around.
