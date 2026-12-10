import { emailTypeValues } from "@cellscribe/contracts";

import type { EmailSummary } from "../schemas/email-summary-schema";
import type { EmailType } from "../schemas/emails-schema";

export type OverviewFlags = { externalSends: boolean; p1Tickets: boolean };

const OWN = "Replies on its own to the internal sender";
const PERSON = "Hands it to a person";
const SORTS = "Sorts and logs it; sends nothing";

function adviseRule(type: EmailType, flags: OverviewFlags): string {
  const rules: Record<EmailType, string> = {
    kpi_report: "Replies on its own to the approved internal list",
    analysis_request: OWN,
    complaint: "Drafts a reply; the care lead approves",
    alarm_notice: flags.p1Tickets
      ? "Updates the ticket; a P1 waits for a named approver"
      : PERSON,
    change_completed: PERSON,
    management_request: flags.externalSends
      ? "Drafts a reply; a manager approves"
      : PERSON,
    unknown: "Holds it in quarantine; the workspace admin decides",
  };
  return rules[type];
}

export function ruleLabelOf(
  type: EmailType,
  autonomy: EmailSummary["autonomy"],
  flags: OverviewFlags,
): string {
  if (autonomy === "observe" && type !== "unknown") return SORTS;
  return adviseRule(type, flags);
}

export const typeOrder: readonly EmailType[] = emailTypeValues;
// Mock only: the release rule each email type follows, worded for the agent's level and the flags that are on (F1 §8, proposed).
