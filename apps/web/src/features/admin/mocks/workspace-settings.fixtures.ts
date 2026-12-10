import { appError } from "@/lib/errors";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type {
  KpiSetting,
  KpiSettingPage,
  WorkspaceSettings,
} from "../schemas/workspace-settings-schema";

const TRACE = "7d41c2e8a9b04f6e8c1d3a5b7e9f0c2a";

const northRegion: WorkspaceSettings = {
  id: NORTH.id,
  name: NORTH.name,
  operator_name: "Sample Telecom",
  region: "North",
  time_zone: NORTH.time_zone,
  data_health_threshold: 80,
  stale_after_hours: 26,
  version: 4,
  allowed_actions: ["edit_details", "edit_time_zone", "edit_limits"],
  withheld_actions: [],
};

function kpi(
  slot: number,
  code: string,
  name: string,
  limits: Pick<KpiSetting, "unit" | "better" | "target" | "alarm_at">,
): KpiSetting {
  const agg = limits.unit === "%" ? "ratio" : "mean";
  return {
    slot,
    code,
    name,
    agg,
    weight_slot: null,
    has_counters: true,
    version: 1,
    ...limits,
  };
}

const percent = (target: number | null, alarm_at: number | null) =>
  ({ unit: "%", better: "higher", target, alarm_at }) as const;

const exportRows: KpiSetting[] = [
  kpi(1, "pscell_change_sr", "PSCell change success", percent(98, 95)),
  kpi(2, "sgnb_addition_sr", "SgNB addition success", percent(98, 95)),
  kpi(3, "dl_throughput", "DL throughput", {
    unit: "Mbps",
    better: "higher",
    target: null,
    alarm_at: null,
  }),
  kpi(4, "rrc_setup_sr", "RRC setup success", percent(99, 97)),
  kpi(5, "availability", "Availability", percent(99, 97)),
  kpi(6, "call_drop_rate", "Call drop rate", {
    unit: "%",
    better: "lower",
    target: 0.5,
    alarm_at: 1,
  }),
];

const page = (data: KpiSetting[]): KpiSettingPage => ({
  data,
  next_cursor: null,
  withheld_actions: [],
});

export const workspaceSettingsFixtures = {
  northRegion,
  invalid: appError("validation", {
    status: 422,
    type: "/problems/validation",
    title: "The request is not valid",
    traceId: TRACE,
    fields: { name: ["Use 2 to 80 characters"] },
    codes: { name: ["length"] },
  }),
  contentChanged: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "The settings changed since you opened them",
    traceId: TRACE,
  }),
};

export const kpiCatalogueFixtures = {
  exportKpis: page(exportRows),
  empty: page([]),
};
// J6's fixtures (J6 §6): North region's settings, the export's six KPIs with proposed limits, an empty catalogue, a 422 and a 412.
