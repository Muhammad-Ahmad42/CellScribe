import {
  type components,
  jobTargetKindValues,
  queueJobAllowed_actionsValues,
  queueJobFailureOneOf0CodeValues,
  queueJobStateValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type QueueJob = components["schemas"]["QueueJob"];
export type QueueJobPage = components["schemas"]["QueueJobPage"];
export type JobsSummary = components["schemas"]["JobsSummary"];
export type JobRetryAccepted = components["schemas"]["JobRetryAccepted"];

const text = () => z.string().check(z.minLength(1));
const count = () => z.int().check(z.gte(0));
const instant = () => z.iso.datetime({ offset: true });

const queueJobSchema = z.object({
  id: z.string().check(z.regex(/^[0-9]+$/)),
  label: text(),
  step: z.nullable(text()),
  state: z.enum(queueJobStateValues),
  attempts: count(),
  max_attempts: count(),
  run_after: instant(),
  queued_at: instant(),
  started_at: z.nullable(instant()),
  failed_at: z.nullable(instant()),
  file: z.nullable(z.object({ name: text(), load_id: z.nullable(z.uuid()) })),
  target: z.nullable(
    z.object({ kind: z.enum(jobTargetKindValues), id: z.uuid() }),
  ),
  failure: z.nullable(
    z.object({
      code: z.enum(queueJobFailureOneOf0CodeValues),
      trace_id: text(),
    }),
  ),
  allowed_actions: z.array(z.enum(queueJobAllowed_actionsValues)),
  withheld_actions: z.array(
    z.object({
      action: text(),
      code: z.enum(withheldActionCodeValues),
      reason: text(),
      required_roles: z.array(text()),
    }),
  ),
});

export const queueJobPageSchema = z.object({
  data: z.array(queueJobSchema),
  next_cursor: z.nullable(text()),
});

export const jobsSummarySchema = z.object({
  running: count(),
  waiting: count(),
  failed: count(),
  oldest_waiting_at: z.nullable(instant()),
  files_in_progress: z.array(
    z.object({
      name: text(),
      load_id: z.nullable(z.uuid()),
      step: text(),
      since: instant(),
    }),
  ),
  checked_at: instant(),
});

export const jobRetryAcceptedSchema = z.object({
  queued: queueJobSchema,
  job: z.object({ id: z.string().check(z.regex(/^[0-9]+$/)) }),
});
// The jobs reads (F4 §6) as the contract types them, with the Zod schemas the live service parses each answer with.
