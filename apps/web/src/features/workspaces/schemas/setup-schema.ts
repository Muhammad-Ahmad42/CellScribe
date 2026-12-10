import {
  type components,
  setupMailboxStateValues,
  setupPartValues,
  setupScheduleCadenceValues,
  setupScheduleFormatsValues,
  setupStepAllowed_actionsValues,
  setupStepKeyValues,
  setupStepStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Setup = components["schemas"]["Setup"];
export type SetupStep = components["schemas"]["SetupStep"];
export type SetupStepKey = components["schemas"]["SetupStepKey"];
export type SetupStepState = components["schemas"]["SetupStepState"];
export type SetupStepUpdate = components["schemas"]["SetupStepUpdate"];
export type SetupMailbox = components["schemas"]["SetupMailbox"];
export type SetupSchedule = components["schemas"]["SetupSchedule"];
export type WithheldAction = components["schemas"]["WithheldAction"];

const text = () => z.string().check(z.minLength(1));
const instant = () => z.iso.datetime({ offset: true });
const count = () => z.int().check(z.gte(0));
const strings = z.record(z.string(), z.string());

const withheldSchema = z.object({
  action: text(),
  code: z.enum(withheldActionCodeValues),
  reason: text(),
  required_roles: z.array(text()),
});

const stepSchema = z.object({
  key: z.enum(setupStepKeyValues),
  required: z.boolean(),
  state: z.enum(setupStepStateValues),
  done_at: z.nullable(instant()),
  skipped_by: z.nullable(text()),
  skipped_at: z.nullable(instant()),
  target: z.nullable(
    z.object({ nav_id: text(), params: strings, query: z.optional(strings) }),
  ),
  allowed_actions: z.array(z.enum(setupStepAllowed_actionsValues)),
  withheld_actions: z.array(withheldSchema),
});

const mailboxSchema = z.object({
  address: text(),
  state: z.enum(setupMailboxStateValues),
  last_received_at: z.nullable(instant()),
  disconnected_at: z.nullable(instant()),
});

type Day = { cadence: string; weekday: unknown; month_day: unknown };

const namesItsDay = ({ cadence, weekday, month_day: day }: Day) =>
  (cadence !== "weekly" || weekday !== null) &&
  (cadence !== "monthly" || day !== null);

const scheduleSchema = z
  .object({
    name: text(),
    cadence: z.enum(setupScheduleCadenceValues),
    at_local: z.string().check(z.regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/)),
    weekday: z.nullable(z.int().check(z.gte(1), z.lte(7))),
    month_day: z.nullable(z.int().check(z.gte(1), z.lte(28))),
    recipient_list_name: text(),
    formats: z.array(z.enum(setupScheduleFormatsValues)).check(z.minLength(1)),
  })
  .check(z.refine(namesItsDay));

export const setupSchema = z.object({
  steps: z.array(stepSchema).check(z.minLength(6)),
  progress: z.object({ done: count(), total: count() }),
  required_done: z.boolean(),
  running: z.object({
    mailbox: z.nullable(mailboxSchema),
    schedules: z.nullable(z.array(scheduleSchema)),
    first_report_at: z.nullable(instant()),
  }),
  partial: z.array(z.enum(setupPartValues)),
  withheld_actions: z.array(withheldSchema),
  version: z.int().check(z.gte(1)),
});
// The setup as B5 and B7 read it (B5 §6, B7 §6): its types from the contract, and the Zod schema the live service parses answers with.
