import type { KpiPage } from "../schemas/choices-schema";

const rows = [
  ["availability", "Availability", "%", "higher"],
  ["rrc_setup_sr", "RRC setup success", "%", "higher"],
  ["call_drop_rate", "Call drop rate", "%", "lower"],
  ["ho_sr", "Handover success", "%", "higher"],
  ["pscell_change_sr", "PSCell change success", "%", "higher"],
  ["sgnb_add_sr", "SgNB addition success", "%", "higher"],
  ["dl_throughput", "Downlink throughput", "Mbps", "higher"],
] as const;

const catalogue: KpiPage = {
  data: rows.map(([code, name, unit, better], index) => ({
    slot: index + 1,
    code,
    name,
    unit,
    better,
  })),
  next_cursor: null,
};

export const kpisFixtures = { catalogue };
// O10's KPI catalogue (O10 §6): the seven KPIs of the mock-api skill, in catalogue order.
