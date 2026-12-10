import {
  alertDirectionValues,
  type components,
  pdfThemeValues,
  reportFormatValues,
  scheduleCadenceValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Schedule = components["schemas"]["Schedule"];
export type SchedulePage = components["schemas"]["SchedulePage"];
export type ScheduleCreate = components["schemas"]["ScheduleCreate"];
export type ScheduleUpdate = components["schemas"]["ScheduleUpdate"];
export type AlertRule = components["schemas"]["AlertRule"];
export type AlertRulePage = components["schemas"]["AlertRulePage"];
export type AlertRuleCreate = components["schemas"]["AlertRuleCreate"];
export type AlertRuleUpdate = components["schemas"]["AlertRuleUpdate"];
export type ScheduleSource = components["schemas"]["ScheduleSource"];
export type ItemAction = Schedule["allowed_actions"][number];
export type WithheldAction = components["schemas"]["WithheldAction"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.nullable(z.iso.datetime({ offset: true }));
const ref = () => z.object({ id: z.uuid(), name: text() });
const actions = () => z.array(z.enum(["edit", "pause", "resume"]));

const withheld = z.array(
  z.object({
    action: text(),
    code: z.enum(withheldActionCodeValues),
    reason: text(),
    required_roles: z.array(text()),
  }),
);

export const scheduleSchema = z.object({
  id: z.uuid(),
  name: text(),
  cadence: z.enum(scheduleCadenceValues),
  at_local: text(),
  weekday: z.nullable(z.int()),
  month_day: z.nullable(z.int()),
  scope: z.object({
    groups: z.union([z.literal("all"), z.array(ref())]),
    kpis: z.union([
      z.literal("all"),
      z.array(z.object({ slot: z.int(), name: text() })),
    ]),
  }),
  recipient_list: ref(),
  formats: z.array(z.enum(reportFormatValues)),
  pdf_theme: z.enum(pdfThemeValues),
  wait_sources: z.array(ref()),
  wait_minutes: z.int(),
  next_due_at: instant(),
  paused_at: instant(),
  paused_by: z.nullable(ref()),
  last_report: z.nullable(
    z.object({ id: z.uuid(), sent_at: z.iso.datetime({ offset: true }) }),
  ),
  version: z.int(),
  allowed_actions: actions(),
  withheld_actions: withheld,
});

export const alertRuleSchema = z.object({
  id: z.uuid(),
  group: ref(),
  kpi: z.object({ slot: z.int(), name: text(), unit: text() }),
  operator: z.enum(alertDirectionValues),
  threshold: z.number(),
  recipient_list: ref(),
  last_fired_at: instant(),
  paused_at: instant(),
  paused_by: z.nullable(ref()),
  version: z.int(),
  allowed_actions: actions(),
  withheld_actions: withheld,
});

const page = <T extends z.ZodMiniType>(item: T) =>
  z.object({
    data: z.array(item),
    next_cursor: z.nullable(text()),
    total: z.int(),
    withheld_actions: withheld,
  });

export const schedulePageSchema = page(scheduleSchema);
export const alertRulePageSchema = page(alertRuleSchema);

export const sourceListSchema = z.object({
  data: z.array(z.object({ id: z.uuid(), name: text() })),
});
// J12's reads at the edge (J12 §6): schedules and alert rules as the contract's Part C draws them, and the sources a schedule waits for.
