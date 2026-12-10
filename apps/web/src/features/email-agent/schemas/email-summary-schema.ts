import {
  agentAutonomyValues,
  type components,
  emailTypeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type EmailSummary = components["schemas"]["EmailSummary"];

const text = () => z.string().check(z.minLength(1));
const count = () => z.int().check(z.gte(0));
const instant = () => z.iso.datetime({ offset: true });

export const emailSummarySchema = z.object({
  day: z.iso.date(),
  total: count(),
  by_type: z
    .array(
      z.object({
        email_type: z.enum(emailTypeValues),
        count: count(),
        rule_label: text(),
      }),
    )
    .check(z.length(7)),
  outcomes: z.object({
    sent_on_its_own: count(),
    waiting: count(),
    quarantined: count(),
    failed: count(),
  }),
  oldest_waiting_since: z.nullable(instant()),
  autonomy: z.enum(agentAutonomyValues),
  has_any_email: z.boolean(),
  stale: z.nullable(
    z.object({
      last_file_at: instant(),
      usual_at: z.nullable(z.string()),
    }),
  ),
  checked_at: instant(),
});
// The Zod schema of getEmailSummary's answer (F1 §6): a day's emails by type and outcome, with the agent's level.
