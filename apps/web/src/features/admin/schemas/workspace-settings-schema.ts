import {
  type components,
  kpiAggregationValues,
  kpiSettingBetterValues,
  withheldActionCodeValues,
  workspaceSettingsAllowed_actionsValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type WorkspaceSettings = components["schemas"]["WorkspaceSettings"];
export type WorkspaceSettingsUpdate =
  components["schemas"]["WorkspaceSettingsUpdate"];
export type KpiSetting = components["schemas"]["KpiSetting"];
export type KpiSettingPage = components["schemas"]["KpiSettingPage"];
export type KpiSettingUpdate = components["schemas"]["KpiSettingUpdate"];
export type WithheldAction = components["schemas"]["WithheldAction"];
export type WorkspaceSettingsAction =
  WorkspaceSettings["allowed_actions"][number];

const text = () => z.string().check(z.minLength(1));

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

export const workspaceSettingsSchema = z.object({
  id: z.uuid(),
  name: text(),
  operator_name: text(),
  region: text(),
  time_zone: text(),
  data_health_threshold: z.int().check(z.minimum(0), z.maximum(100)),
  stale_after_hours: z.int().check(z.minimum(24), z.maximum(72)),
  version: z.int().check(z.minimum(1)),
  allowed_actions: z.array(z.enum(workspaceSettingsAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

export const kpiSettingSchema = z.object({
  slot: z.int().check(z.minimum(1)),
  code: text(),
  name: text(),
  unit: text(),
  better: z.enum(kpiSettingBetterValues),
  agg: z.enum(kpiAggregationValues),
  weight_slot: z.nullable(z.int()),
  has_counters: z.boolean(),
  target: z.nullable(z.number()),
  alarm_at: z.nullable(z.number()),
  version: z.int().check(z.minimum(1)),
});

export const kpiSettingPageSchema = z.object({
  data: z.array(kpiSettingSchema),
  next_cursor: z.nullable(text()),
  withheld_actions: z.array(withheldSchema),
});
// J6's shapes from the contract (J6 §6): the workspace settings, one KPI's limits and the KPI page, checked by Zod at the edge.
