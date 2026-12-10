import type { EmailListItem, EmailType } from "../schemas/emails-schema";
import { email, from, high } from "./emails-build";

const SEED_COUNT = 50;
const FIRST_AT = Date.parse("2026-11-17T03:12:00Z");
const STEP_MINUTES = 893;
const MINUTE_MS = 60_000;
const OPERATOR = "operator.example";

type Kind = {
  type: EmailType;
  name: string;
  address: string;
  subject: string;
  files: number;
};

const KINDS: readonly Kind[] = [
  {
    type: "kpi_report",
    name: "OSS report scheduler",
    address: `prs-scheduler@${OPERATOR}`,
    subject: "Daily KPI report, North region",
    files: 4,
  },
  {
    type: "analysis_request",
    name: "NOC shift lead",
    address: `noc.shift@${OPERATOR}`,
    subject: "Accessibility on the north cluster since Friday",
    files: 0,
  },
  {
    type: "alarm_notice",
    name: "NOC fault management",
    address: `fm-alerts@${OPERATOR}`,
    subject: "Transport alarm on a ring, several cells",
    files: 0,
  },
  {
    type: "analysis_request",
    name: "RAN optimisation",
    address: `ran.optimisation@${OPERATOR}`,
    subject: "Call drop rate on NR_0412_1, last 3 days",
    files: 0,
  },
  {
    type: "complaint",
    name: "Care team",
    address: `care.team@${OPERATOR}`,
    subject: "Fwd: Calls drop in the evening",
    files: 0,
  },
  {
    type: "change_completed",
    name: "Change management",
    address: `change.mgmt@${OPERATOR}`,
    subject: "CR done: parameter change on a cluster",
    files: 0,
  },
];

type Outcome = Pick<EmailListItem, "state"> & {
  detail: Parameters<typeof email>[0]["detail"];
};

function stateOf(index: number): Outcome {
  if (index % 11 === 5) {
    return {
      state: "failed",
      detail: { code: "step_failed", step: "drafting" },
    };
  }
  if (index % 7 === 3) {
    return { state: "handed_over", detail: { code: "type_rule" } };
  }
  return { state: "sent", detail: { code: "on_its_own" } };
}

function seedRow(index: number): EmailListItem {
  const kind = KINDS[index % KINDS.length] as Kind;
  const at = FIRST_AT - index * STEP_MINUTES * MINUTE_MS;
  const number = String(index + 1).padStart(4, "0");
  const outcome = stateOf(index);
  const sentAt = new Date(at + 3 * MINUTE_MS).toISOString();
  const held = index % 17 === 9;
  if (held) {
    return email({
      id: `019a5100-0000-7000-8000-00000000${number}`,
      thread: `019a5200-0000-7000-8000-00000000${number}`,
      received_at: new Date(at).toISOString(),
      sender: from(null, "offers@unknown-sender.example"),
      subject: "Special offer for your team",
      email_type: "unknown",
      confidence: null,
      unclassified_reason: "held_at_gate",
      attachment_count: 0,
      state: "quarantined",
      detail: { hold_reason: "sender_not_allowed" },
    });
  }
  return email({
    id: `019a5100-0000-7000-8000-00000000${number}`,
    thread: `019a5200-0000-7000-8000-00000000${number}`,
    received_at: new Date(at).toISOString(),
    sender: from(kind.name, kind.address),
    subject: kind.subject,
    email_type: kind.type,
    confidence: high(88 + (index % 11)),
    unclassified_reason: null,
    attachment_count: kind.files,
    state: outcome.state,
    detail: { ...outcome.detail, at: sentAt },
  });
}

export const seededEmails: readonly EmailListItem[] = Array.from(
  { length: SEED_COUNT },
  (_, index) => seedRow(index),
);
// Mock only: fifty older emails from 17 Nov back to 18 Oct, in a fixed order, so the list holds 60 and pages at 50.
