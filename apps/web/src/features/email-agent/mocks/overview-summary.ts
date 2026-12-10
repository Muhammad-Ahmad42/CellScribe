import { scenarioFor, variantFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";

import type { EmailSummary } from "../schemas/email-summary-schema";
import { EMAILS_SOURCE } from "./emails-problems";
import { ruleLabelOf } from "./overview-rules";

const STALE = { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" };

function levelOf(base: EmailSummary): EmailSummary["autonomy"] {
  const variant = variantFor(EMAILS_SOURCE);
  if (variant === "overviewObserve") return "observe";
  if (variant === "overviewActWithApproval") return "act_with_approval";
  return base.autonomy;
}

function emptied(base: EmailSummary): EmailSummary {
  return {
    ...base,
    total: 0,
    by_type: base.by_type.map((row) => ({ ...row, count: 0 })),
    outcomes: { sent_on_its_own: 0, waiting: 0, quarantined: 0, failed: 0 },
    oldest_waiting_since: null,
  };
}

export function shapeSummary(
  base: EmailSummary,
  workspaceId: string,
): EmailSummary {
  const member = mockMember(workspaceId);
  const flags = {
    externalSends: member?.flagOn("external_sends") ?? false,
    p1Tickets: member?.flagOn("p1_tickets") ?? false,
  };
  const autonomy = levelOf(base);
  const shaped: EmailSummary = {
    ...base,
    autonomy,
    by_type: base.by_type.map((row) => ({
      ...row,
      rule_label: ruleLabelOf(row.email_type, autonomy, flags),
    })),
    stale: scenarioFor(EMAILS_SOURCE) === "stale" ? STALE : base.stale,
  };
  return variantFor(EMAILS_SOURCE) === "overviewNoneToday"
    ? emptied(shaped)
    : shaped;
}
// Mock only: F2's day summary with F1's rule wording, the level a variant names, a day with no email, and the stale scenario's mark.
