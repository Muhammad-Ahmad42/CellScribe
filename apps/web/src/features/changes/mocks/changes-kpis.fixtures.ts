import type { ChangesKpiPage } from "../schemas/changes-schema";

const rows = [
  ["availability", "Availability", "%", "higher"],
  ["rrc_setup_sr", "RRC setup success", "%", "higher"],
  ["call_drop_rate", "Call drop rate", "%", "lower"],
  ["ho_sr", "Handover success", "%", "higher"],
  ["pscell_change_sr", "PSCell change success", "%", "higher"],
  ["sgnb_add_sr", "SgNB addition success", "%", "higher"],
  ["dl_throughput", "Downlink throughput", "Mbps", "higher"],
] as const;

export const kpisNorth: ChangesKpiPage = {
  data: rows.map(([code, name, unit, better], index) => ({
    slot: index + 1,
    code,
    name,
    unit,
    better,
  })),
  next_cursor: null,
};

export const PSCELL_KPI = {
  code: "pscell_change_sr",
  name: "PSCell change success",
  unit: "%",
  better: "higher",
} as const;
// D9's KPI catalogue (D9 §6, Q2): the export's seven KPIs for "KPI it should improve", and the reference issue's KPI.
