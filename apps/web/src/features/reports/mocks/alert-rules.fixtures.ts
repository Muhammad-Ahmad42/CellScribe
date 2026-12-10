import type { AlertRule, AlertRulePage } from "../schemas/schedules-schema";
import { groupsFixtures, NORTH_CLUSTER_ID } from "./groups.fixtures";
import { RAN_OPTIMISATION_ID } from "./recipient-lists.fixtures";
import { ALI } from "./schedules.fixtures";

const groupNamed = (name: string) => {
  const found = groupsFixtures.list.data.find((each) => each.name === name);
  return { id: found?.id ?? NORTH_CLUSTER_ID, name };
};

const northPscell: AlertRule = {
  id: "019a7a20-2c3d-7e4f-9a5b-6c7d8e9f0a01",
  group: groupNamed("North cluster"),
  kpi: { slot: 5, name: "PSCell change success", unit: "%" },
  operator: "below",
  threshold: 70,
  recipient_list: { id: RAN_OPTIMISATION_ID, name: "RAN optimisation" },
  last_fired_at: "2026-11-18T03:45:00Z",
  paused_at: null,
  paused_by: null,
  version: 1,
  allowed_actions: ["edit", "pause"],
  withheld_actions: [],
};

const southDrops: AlertRule = {
  ...northPscell,
  id: "019a7a20-3d4e-7f50-ab6c-7d8e9f0a1b12",
  group: groupNamed("South cluster"),
  kpi: { slot: 3, name: "Call drop rate", unit: "%" },
  operator: "above",
  threshold: 2,
  recipient_list: {
    id: "019a6f50-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    name: "Optimisation team",
  },
  last_fired_at: null,
  version: 2,
};

const centralThroughput: AlertRule = {
  ...northPscell,
  id: "019a7a20-4e5f-7061-bc7d-8e9f0a1b2c23",
  group: groupNamed("Central"),
  kpi: { slot: 7, name: "DL throughput", unit: "Mbps" },
  threshold: 50,
  recipient_list: {
    id: "019a6f50-3c4d-7e5f-a061-7c8d9e0f1a23",
    name: "Transport team",
  },
  last_fired_at: "2026-11-11T03:50:00Z",
  paused_at: "2026-11-12T07:10:00Z",
  paused_by: ALI,
  allowed_actions: ["edit", "resume"],
  version: 3,
};

const page = (data: AlertRule[]): AlertRulePage => ({
  data,
  next_cursor: null,
  total: data.length,
  withheld_actions: [],
});

export const alertRulesFixtures = {
  northRegion: page([northPscell, southDrops, centralThroughput]),
  empty: page([]),
};
// J12's alert rules (J12 §6), all fake: North cluster's PSCell limit, South cluster's drops not sent yet, and Central's paused one.
