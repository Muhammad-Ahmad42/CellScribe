import type { Reply, ReplyStep } from "../schemas/reply-schema";

export const YOU = {
  id: "019a6e8b-41d2-7a6c-8e15-9c3f2b7d4a60",
  name: "Muhammad Aziz",
};

type StepKind = ReplyStep["kind"];
type StepState = ReplyStep["state"];

export const step = (
  kind: StepKind,
  state: StepState,
  at: string | null,
  extra: Partial<ReplyStep> = {},
): ReplyStep => ({
  kind,
  state,
  at,
  by_name: null,
  by_you: false,
  line: null,
  ...extra,
});

export function waitingSteps(
  drafted: string,
  requested: string,
  rule: string,
): ReplyStep[] {
  return [
    step("drafted", "done", drafted, {
      line: "Read-only queries on 17 Nov files",
    }),
    step("checked", "done", drafted, { line: "No figures in the reply" }),
    step("waiting", "current", requested, { line: rule }),
    step("sending", "to_do", null),
  ];
}

export function decided(
  reply: Reply,
  decision: "approved" | "rejected",
  at: string,
  extra: { reason_label?: string; by?: { id: string; name: string } } = {},
): Reply {
  if (!reply.approval) return reply;
  const by = extra.by ?? YOU;
  return {
    ...reply,
    approval: {
      ...reply.approval,
      status: "decided",
      decision,
      decided_by: by,
      decided_at: at,
      reason_label: extra.reason_label ?? null,
      waiting_for_you: false,
    },
    allowed_actions: [],
    withheld_actions: [],
  };
}

const done = (reply: Reply) =>
  reply.steps.filter(({ state }) => state === "done");

export function sentAt(reply: Reply, at: string): Reply {
  const approved = decided(reply, "approved", at);
  return {
    ...approved,
    delivery: { status: "sent", sent_at: at, attempts: 1 },
    steps: [
      ...done(reply),
      step("approved", "done", at, { by_name: YOU.name, by_you: true }),
      step("sent", "done", at),
    ],
  };
}

export function deliveryState(
  reply: Reply,
  at: string,
  status: "sending" | "failed",
): Reply {
  const approved = decided(reply, "approved", at);
  const last =
    status === "sending"
      ? step("sending", "current", at)
      : step("send_failed", "failed", at);
  return {
    ...approved,
    delivery: { status, sent_at: null, attempts: status === "failed" ? 3 : 1 },
    steps: [
      ...done(reply),
      step("approved", "done", at, { by_name: YOU.name, by_you: true }),
      last,
    ],
  };
}

export function rejectedAt(reply: Reply, at: string, reason: string): Reply {
  const rejected = decided(reply, "rejected", at, { reason_label: reason });
  return {
    ...rejected,
    steps: [
      ...done(reply),
      step("rejected", "stopped", at, { by_name: YOU.name, by_you: true }),
      step("sending", "stopped", null),
    ],
  };
}

export function expiredAt(reply: Reply, at: string): Reply {
  if (!reply.approval) return reply;
  return {
    ...reply,
    approval: { ...reply.approval, status: "expired", waiting_for_you: false },
    allowed_actions: [],
    steps: [...done(reply), step("expired", "stopped", at)],
  };
}
// Mock only: the decided, sent, sending, failed, rejected and expired forms of a reply, built from its waiting form.
