import type { AgentRun, AgentRunApproval } from "../schemas/agent-run-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import type { Reply } from "../schemas/reply-schema";
import { NO_DETAIL } from "./emails-build";
import type { RunKind } from "./run-forms";

export const OWN_RULE = "Routine internal reply: sent on its own";
const HAND_RULE = "Alarm and outage notices go to a person";
const OBSERVE_RULE = "The agent level is Observe";

const STATUS: Readonly<Record<RunKind, AgentRun["status"]>> = {
  own: "sent",
  approved: "sent",
  waiting: "waiting",
  sending: "processing",
  deliveryFailed: "failed",
  stepFailed: "failed",
  limit: "failed",
  attention: "failed",
  asked: "asked_sender",
  handed: "handed_over",
  observe: "handed_over",
  rejected: "handed_over",
  expired: "handed_over",
  processing: "processing",
  analysisWait: "processing",
};

const CODE: Readonly<Partial<Record<RunKind, string>>> = {
  own: "on_its_own",
  approved: "after_approval",
  deliveryFailed: "delivery_failed",
  stepFailed: "step_failed",
  limit: "limit_reached",
  attention: "needs_attention",
  handed: "type_rule",
  observe: "observe_level",
  rejected: "reply_rejected",
  expired: "approval_expired",
};

export function detailOf(
  kind: RunKind,
  step: string | null,
  at: string,
  reply: Reply | null,
  item: EmailListItem,
) {
  const approval = reply?.approval ?? null;
  const waiting = kind === "waiting";
  const detail = {
    ...NO_DETAIL,
    code: CODE[kind] ?? null,
    step: kind === "analysisWait" ? "waiting_for_analysis" : step,
    at: waiting || kind === "processing" ? null : at,
    approver_label: waiting
      ? (approval?.approver_label ?? item.state_detail.approver_label)
      : null,
    waiting_since: waiting ? (approval?.requested_at ?? at) : null,
    waiting_for_you: waiting && Boolean(approval?.waiting_for_you),
  };
  return { status: STATUS[kind], state_detail: detail } as Pick<
    AgentRun,
    "status" | "state_detail"
  >;
}

export function ruleOf(kind: RunKind, reply: Reply | null): string | null {
  if (reply?.approval) return reply.approval.rule_label;
  if (kind === "handed") return HAND_RULE;
  if (kind === "observe") return OBSERVE_RULE;
  return kind === "asked" ? null : OWN_RULE;
}

export function approvalOf(
  kind: RunKind,
  reply: Reply | null,
  item: EmailListItem,
  requestedAt: string,
): AgentRunApproval | null {
  if (reply?.approval) {
    const actions = reply.allowed_actions.filter(
      (each): each is "approve" | "reject" => each !== "edit",
    );
    return {
      ...reply.approval,
      allowed_actions: actions,
      withheld_actions: reply.withheld_actions,
    };
  }
  if (kind !== "waiting") return null;
  return {
    id: `019e${item.id.slice(4)}`,
    status: "pending",
    decision: null,
    requested_at: requestedAt,
    decided_by: null,
    decided_at: null,
    reason_label: null,
    content_hash:
      "sha256:84e0c0eafaa95a34c293f278ac52e45ce537bab5e752a00e6959a13ae103b65a",
    rule_label: "Ticket drafts: a person approves",
    approver_label: item.state_detail.approver_label ?? "A person",
    waiting_for_you: false,
    allowed_actions: [],
    withheld_actions: [],
  };
}

export function deliveryOf(
  kind: RunKind,
  reply: Reply | null,
  item: EmailListItem,
  at: string,
): AgentRun["delivery"] {
  const sender = {
    label: item.sender.name ?? item.sender.address,
    external: false,
  };
  const team =
    item.email_type === "kpi_report" ? "Optimisation team" : sender.label;
  const to = reply ? reply.recipients.to : [{ label: team, external: false }];
  const none = { status: "not_sent", sent_at: null, attempts: 0 } as const;
  const sent = { status: "sent", sent_at: at, attempts: 1 } as const;
  if (reply) {
    return { ...reply.delivery, kind: "reply", to, cc: reply.recipients.cc };
  }
  if (kind === "asked")
    return { ...sent, kind: "question", to: [sender], cc: [] };
  if (kind === "own" || kind === "approved")
    return { ...sent, kind: "reply", to, cc: [] };
  if (kind === "deliveryFailed") {
    return {
      status: "failed",
      sent_at: null,
      attempts: 3,
      kind: "reply",
      to,
      cc: [],
    };
  }
  return { ...none, kind: "none", to: [], cc: [] };
}
// Mock only: a run's email state and detail, its release rule, approval and delivery, for each form it takes.
