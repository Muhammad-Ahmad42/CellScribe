import { emailTypeValues } from "@cellscribe/contracts";

import { now } from "@/lib/clock";
import { zonedDay } from "@/lib/format";

import type { EmailSummary } from "../schemas/email-summary-schema";
import type { EmailListItem } from "../schemas/emails-schema";

const LABELS = {
  routine: "Routine internal reply: sent on its own",
  complaint: "Complaint replies: the care lead approves",
  person: "Handed to a person",
  held: "Held in quarantine",
} as const;

const RULES: Record<(typeof emailTypeValues)[number], string> = {
  kpi_report: LABELS.routine,
  analysis_request: LABELS.routine,
  complaint: LABELS.complaint,
  alarm_notice: LABELS.person,
  change_completed: LABELS.person,
  management_request: LABELS.person,
  unknown: LABELS.held,
};

export function summaryOf(
  items: readonly EmailListItem[],
  day: string,
  zone: string,
  everything: boolean,
): EmailSummary {
  const ofDay = items.filter(
    (item) => zonedDay(item.received_at, zone) === day,
  );
  const count = (pick: (item: EmailListItem) => boolean) =>
    ofDay.filter(pick).length;
  const waiting = ofDay
    .filter((item) => item.state === "waiting")
    .map((item) => item.state_detail.waiting_since ?? "")
    .sort();
  return {
    day,
    total: ofDay.length,
    by_type: emailTypeValues.map((email_type) => ({
      email_type,
      count: count((item) => item.email_type === email_type),
      rule_label: RULES[email_type],
    })),
    outcomes: {
      sent_on_its_own: count(
        (item) =>
          item.state === "sent" && item.state_detail.code === "on_its_own",
      ),
      waiting: waiting.length,
      quarantined: count((item) => item.state === "quarantined"),
      failed: count((item) => item.state === "failed"),
    },
    oldest_waiting_since: waiting[0] ?? null,
    autonomy: "advise",
    has_any_email: everything,
    stale: null,
    checked_at: new Date(now()).toISOString(),
  };
}
// Mock only: a day's summary counted from the rows of that day in the workspace's zone, as the agent module composes it.
