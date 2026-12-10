import {
  type components,
  emailTypeValues,
  healthPartMetaStatusValues,
  operationsPeriodValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Operations = components["schemas"]["Operations"];
export type OperationsPeriod = Operations["period"];
export type EmailCounts = components["schemas"]["EmailCounts"];
export type ReplyCounts = components["schemas"]["ReplyCounts"];
export type ReportCounts = components["schemas"]["ReportCounts"];
export type DayScore = components["schemas"]["DayScore"];
export type EmailType = components["schemas"]["EmailType"];

const text = () => z.string().check(z.minLength(1));
const count = () => z.number();

const part = <T extends z.ZodMiniType>(value: T) =>
  z.looseObject({
    status: z.enum(healthPartMetaStatusValues),
    checked_at: text(),
    trace_id: z.nullable(text()),
    value: z.nullable(value),
  });

export const operationsSchema = z.looseObject({
  period: z.enum(operationsPeriodValues),
  from: text(),
  to: text(),
  days_in_period: count(),
  days_with_data: count(),
  emails: part(
    z.looseObject({
      total: count(),
      by_type: z.array(
        z.looseObject({
          email_type: z.enum(emailTypeValues),
          count: count(),
          sent_on_its_own: count(),
          approved_then_sent: count(),
        }),
      ),
    }),
  ),
  replies: part(
    z.looseObject({
      total: count(),
      sent_on_its_own: count(),
      approved_then_sent: count(),
      waiting: count(),
    }),
  ),
  reports: part(
    z.looseObject({
      total: count(),
      on_time: count(),
      late: count(),
      not_delivered: count(),
      late_reports: z.array(
        z.looseObject({
          report_id: text(),
          title: text(),
          due_at: text(),
          sent_at: text(),
        }),
      ),
    }),
  ),
  data_health: part(
    z.array(
      z.looseObject({
        day: text(),
        score: z.nullable(count()),
        missing_reason: z.nullable(
          z.looseObject({ code: text(), text: text() }),
        ),
      }),
    ),
  ),
  partial: z.nullable(
    z.looseObject({
      files_loaded: count(),
      files_expected: count(),
      load_id: text(),
    }),
  ),
  stale: z.nullable(
    z.looseObject({ last_file_at: text(), usual_at: z.nullable(text()) }),
  ),
  checked_at: text(),
});
// H3's composed read from the contract (H3 §6): four parts that each load or fail alone; Zod for the live answer.
