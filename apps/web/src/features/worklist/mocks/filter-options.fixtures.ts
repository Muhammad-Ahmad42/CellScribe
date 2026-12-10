import type {
  AssigneeList,
  BandList,
  GroupPage,
  KpiPage,
} from "../lib/worklist-page-types";
import { YOU } from "./worklist-page-rows";

export const GROUP_NORTH = "019a6f40-1a2b-7c3d-8e4f-5a6b7c8d9e21";
export const GROUP_SOUTH = "019a6f40-2b3c-7d4e-8f50-6a7b8c9d0e22";
export const GROUP_CENTRAL = "019a6f40-3c4d-7e5f-8a60-7b8c9d0e1f23";

const list: GroupPage = {
  data: [
    { id: GROUP_CENTRAL, kind: "region", name: "Central", cell_count: 312 },
    {
      id: GROUP_NORTH,
      kind: "cluster",
      name: "North cluster",
      cell_count: 402,
    },
    {
      id: GROUP_SOUTH,
      kind: "cluster",
      name: "South cluster",
      cell_count: 242,
    },
  ],
  next_cursor: null,
};

export const groupSites: Record<string, (site: number) => boolean> = {
  [GROUP_CENTRAL]: (site) => site >= 300 && site < 500,
  [GROUP_NORTH]: (site) => site < 400,
  [GROUP_SOUTH]: (site) => site >= 400,
};

export const groupsFixtures = {
  list,
  none: { data: [], next_cursor: null } satisfies GroupPage,
};

export const bandsFixtures = {
  north: { data: ["n78", "n41", "n28"] } satisfies BandList,
  none: { data: [] } satisfies BandList,
};

const kpi = (slot: number, code: string, name: string, unit = "%") => ({
  slot,
  code,
  name,
  unit,
  better: code === "call_drop_rate" ? ("lower" as const) : ("higher" as const),
});

export const kpisFixtures = {
  catalogue: {
    data: [
      kpi(1, "availability", "Availability"),
      kpi(2, "rrc_setup_sr", "RRC setup success"),
      kpi(3, "call_drop_rate", "Call drop rate"),
      kpi(4, "ho_sr", "Handover success"),
      kpi(5, "pscell_change_sr", "PSCell change success"),
      kpi(6, "sgnb_add_sr", "SgNB addition success"),
      kpi(7, "dl_throughput", "Downlink throughput", "Mbps"),
    ],
    next_cursor: null,
  } satisfies KpiPage,
};

export const assigneesNorth: AssigneeList = {
  data: [
    { id: "019a6e8e-6b21-7c31-8d41-5e51f61a7182", name: "Bilal Ahmed" },
    YOU,
    { id: "019a6e8f-7c32-7d42-8e52-6f62a72b8293", name: "Omer Farooq" },
    { id: "019a6e8d-5a10-7b20-8c30-4d40e50f6071", name: "Sara Nasser" },
  ],
  truncated: false,
};
// O15's lists of values (O15 §6) and the Assign menu's people (D2 §6): North's groups, bands, KPI catalogue and triage team.
