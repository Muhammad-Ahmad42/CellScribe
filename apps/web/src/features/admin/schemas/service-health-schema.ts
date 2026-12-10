import {
  aiSpendStateValues,
  type components,
  healthAlertKindValues,
  healthAlertSeverityValues,
  healthPartMetaStatusValues,
  mailboxStateValues,
  reportArrivalStateValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ServiceHealth = components["schemas"]["ServiceHealth"];
export type HealthAlert = components["schemas"]["HealthAlert"];
export type HealthAlertKind = components["schemas"]["HealthAlertKind"];
export type HealthMailbox = components["schemas"]["Mailbox"];
export type ReportArrival = components["schemas"]["ReportArrival"];
export type HealthQueue = components["schemas"]["JobsSummary"];
export type DataHealthTrend = components["schemas"]["DataHealthTrend"];
export type AiSpend = components["schemas"]["AiSpend"];
export type HealthPartName =
  "mailbox" | "reports" | "queue" | "data_health" | "ai_spend";

const text = () => z.string().check(z.minLength(1));
const count = () => z.number().check(z.int(), z.nonnegative());

const part = <T extends z.ZodMiniType>(value: T) =>
  z.object({
    status: z.enum(healthPartMetaStatusValues),
    checked_at: text(),
    trace_id: z.nullable(text()),
    value: z.nullable(value),
  });

const mailboxSchema = z.looseObject({
  id: text(),
  address: text(),
  state: z.enum(mailboxStateValues),
  state_since: text(),
  last_received_at: z.nullable(text()),
});

const reportSchema = z.object({
  source_id: text(),
  source_label: text(),
  usual_at: z.nullable(text()),
  alert_after: z.nullable(text()),
  last_arrived_at: z.nullable(text()),
  state: z.enum(reportArrivalStateValues),
  late_minutes: z.nullable(count()),
});

const queueSchema = z.looseObject({
  running: count(),
  waiting: count(),
  failed: count(),
  oldest_waiting_at: z.nullable(text()),
});

const trendSchema = z.object({
  threshold: z.number(),
  latest_load_id: z.nullable(text()),
  days: z.array(
    z.object({
      day: text(),
      score: z.nullable(z.number()),
      missing_reason: z.nullable(z.looseObject({ text: text() })),
    }),
  ),
});

const spendSchema = z.object({
  day: text(),
  spent: z.number(),
  budget: z.nullable(z.number()),
  currency: text(),
  state: z.enum(aiSpendStateValues),
  held_jobs: count(),
  resets_at: text(),
});

export const serviceHealthSchema = z.object({
  generated_at: text(),
  alerts: z.array(
    z.object({
      kind: z.enum(healthAlertKindValues),
      severity: z.enum(healthAlertSeverityValues),
      since: text(),
      params: z.looseObject({}),
    }),
  ),
  mailbox: part(mailboxSchema),
  reports: part(z.array(reportSchema)),
  queue: part(queueSchema),
  data_health: part(trendSchema),
  ai_spend: part(spendSchema),
});
// J21's health read from the contract (J21 §6): five parts that each load or fail alone, and the active alerts; Zod for the live answer.
