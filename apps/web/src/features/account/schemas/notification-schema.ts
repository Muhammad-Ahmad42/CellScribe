import {
  alertDirectionValues,
  approvalSubjectTypeValues,
  type components,
  emailTypeValues,
  holdReasonValues,
  notificationSubjectStateValues,
  reportKindValues,
  reportNotBuiltReasonValues,
  serviceAlertKindValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Notification = components["schemas"]["Notification"];
export type NotificationKind = components["schemas"]["NotificationKind"];
export type NotificationPage = components["schemas"]["NotificationPage"];
export type NotificationTarget = components["schemas"]["NotificationTarget"];

const text = () => z.string().check(z.minLength(1));
const strings = z.record(z.string(), z.string());

const targetSchema = z.object({
  nav_id: text(),
  params: strings,
  query: z.optional(strings),
});

const common = {
  id: z.uuid(),
  created_at: z.iso.datetime({ offset: true }),
  read_at: z.nullable(z.iso.datetime({ offset: true })),
  target: z.nullable(targetSchema),
  subject_state: z.enum(notificationSubjectStateValues),
};

function variant<K extends string, P extends z.ZodMiniType>(
  kind: K,
  params: P,
) {
  return z.object({ ...common, kind: z.literal(kind), params });
}

const emailType = z.enum(emailTypeValues);

const serviceAlertParams = z.strictObject({
  alert_kind: z.enum(serviceAlertKindValues),
  usual_at: z.optional(z.string().check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/))),
  day: z.optional(z.iso.date()),
  score: z.optional(z.int().check(z.gte(0), z.lte(100))),
  spent: z.optional(z.number().check(z.gte(0))),
  budget: z.optional(z.number().check(z.gte(0))),
  currency: z.optional(z.string().check(z.regex(/^[A-Z]{3}$/))),
  file_name: z.optional(text()),
});

export const notificationSchema = z.discriminatedUnion("kind", [
  variant(
    "approval_requested",
    z.strictObject({
      subject_type: z.enum(approvalSubjectTypeValues),
      label: text(),
    }),
  ),
  variant(
    "alert",
    z.strictObject({
      group_name: text(),
      kpi_name: text(),
      direction: z.enum(alertDirectionValues),
      limit: z.number(),
      unit: text(),
    }),
  ),
  variant(
    "report_sent",
    z.strictObject({
      report_kind: z.enum(reportKindValues),
      recipient_list_name: text(),
    }),
  ),
  variant(
    "analysis_finished",
    z.strictObject({ day: z.iso.date(), issue_count: z.int().check(z.gte(0)) }),
  ),
  variant(
    "quarantine_held",
    z.strictObject({ reason: z.enum(holdReasonValues) }),
  ),
  variant("service_alert", serviceAlertParams),
  variant(
    "reply_send_failed",
    z.strictObject({
      email_type: emailType,
      attempts: z.int().check(z.gte(1)),
    }),
  ),
  variant(
    "report_not_built",
    z.strictObject({
      report_title: text(),
      reason: z.enum(reportNotBuiltReasonValues),
    }),
  ),
  variant("hand_over", z.strictObject({ email_type: emailType })),
  variant(
    "audit_chain_broken",
    z.strictObject({ broken_at_seq: z.int().check(z.gte(1)) }),
  ),
  variant(
    "admin_assigned",
    z.strictObject({ person_name: text(), workspace_name: text() }),
  ),
]);

export const notificationPageSchema = z.object({
  data: z.array(notificationSchema),
  next_cursor: z.nullable(text()),
});
// The Zod schemas of O3's list (contract NotificationPage): one variant per kind with its line's parts, checked at the service edge.
