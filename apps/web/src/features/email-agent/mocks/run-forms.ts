import type { AgentRun } from "../schemas/agent-run-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import type { Reply } from "../schemas/reply-schema";
import type { StepEntry, StepKey, StepState } from "./run-steps-plan";

export type RunKind =
  | "own"
  | "approved"
  | "waiting"
  | "sending"
  | "deliveryFailed"
  | "stepFailed"
  | "limit"
  | "attention"
  | "asked"
  | "handed"
  | "observe"
  | "rejected"
  | "expired"
  | "processing"
  | "analysisWait";

export const OWN: readonly StepKey[] = [
  "received",
  "gating",
  "classifying",
  "extracting",
  "planning",
  "running_tools",
  "drafting",
  "checking",
  "releasing",
  "sending",
  "closed",
];

const APPROVED: readonly StepKey[] = OWN.flatMap((key) =>
  key === "sending" ? (["approval", key] as const) : [key],
);

const HEAD: readonly StepKey[] = ["received", "gating", "classifying"];

const KEYS: Readonly<Record<RunKind, readonly StepKey[]>> = {
  own: OWN,
  approved: APPROVED,
  waiting: APPROVED,
  sending: APPROVED,
  deliveryFailed: APPROVED,
  stepFailed: OWN,
  limit: OWN,
  attention: OWN,
  asked: [...HEAD, "asking", "closed"],
  handed: [...HEAD, "extracting", "handing_over", "closed"],
  observe: [...HEAD, "extracting", "closed"],
  rejected: APPROVED,
  expired: APPROVED,
  processing: OWN,
  analysisWait: OWN,
};

const OPEN: Readonly<Partial<Record<RunKind, StepKey>>> = {
  waiting: "approval",
  sending: "sending",
  deliveryFailed: "sending",
  limit: "running_tools",
  attention: "planning",
  rejected: "approval",
  expired: "approval",
  analysisWait: "running_tools",
};

const OPEN_STATE: Readonly<Partial<Record<RunKind, StepState>>> = {
  waiting: "running",
  sending: "running",
  deliveryFailed: "failed",
  stepFailed: "failed",
  limit: "failed",
  attention: "failed",
  rejected: "stopped",
  expired: "stopped",
  processing: "running",
  analysisWait: "running",
};

export function entriesOf(
  kind: RunKind,
  failing: StepKey,
  approval = true,
): StepEntry[] {
  const keys = KEYS[kind].filter((key) => approval || key !== "approval");
  const open = OPEN_STATE[kind];
  const chosen = kind === "stepFailed" || kind === "processing";
  const at = chosen ? failing : OPEN[kind];
  const index = at ? keys.indexOf(at) : -1;
  return keys.map((key, position): StepEntry => {
    if (!open || index < 0 || position < index) return [key, "done"];
    if (position === index) return [key, open];
    const ended = open === "failed" || open === "stopped";
    if (key === "closed" && ended && kind !== "deliveryFailed") {
      return [key, open === "stopped" ? "done" : "not_run"];
    }
    return [key, ended ? "not_run" : "waiting"];
  });
}

function afterApproval(reply: Reply): RunKind {
  const { approval, delivery } = reply;
  if (approval?.status === "pending") return "waiting";
  if (approval?.status === "expired") return "expired";
  if (approval?.decision === "rejected") return "rejected";
  if (delivery.status === "failed") return "deliveryFailed";
  return delivery.status === "sending" ? "sending" : "approved";
}

const BY_CODE: Readonly<Record<string, RunKind>> = {
  on_its_own: "own",
  after_approval: "approved",
  delivery_failed: "deliveryFailed",
  step_failed: "stepFailed",
  limit_reached: "limit",
  needs_attention: "attention",
  type_rule: "handed",
  observe_level: "observe",
  reply_rejected: "rejected",
  approval_expired: "expired",
};

export function kindOf(item: EmailListItem, reply: Reply | null): RunKind {
  if (reply) return afterApproval(reply);
  const { state, state_detail: detail } = item;
  if (state === "asked_sender") return "asked";
  if (state === "waiting") return "waiting";
  if (state === "processing") {
    return detail.step === "waiting_for_analysis"
      ? "analysisWait"
      : "processing";
  }
  return BY_CODE[detail.code ?? "on_its_own"] ?? "own";
}

const STATES: Readonly<Record<RunKind, AgentRun["state"]>> = {
  own: "done",
  approved: "done",
  waiting: "waiting",
  sending: "sending",
  deliveryFailed: "failed",
  stepFailed: "failed",
  limit: "failed",
  attention: "needs_attention",
  asked: "closed",
  handed: "closed",
  observe: "closed",
  rejected: "closed",
  expired: "closed",
  processing: "running_tools",
  analysisWait: "waiting",
};

const LIVE: readonly AgentRun["state"][] = [
  "classifying",
  "extracting",
  "planning",
  "running_tools",
  "drafting",
  "checking",
  "releasing",
  "sending",
];

export function stateOf(kind: RunKind, open?: StepKey): AgentRun["state"] {
  const live = LIVE.find((each) => each === open);
  return kind === "processing" && live ? live : STATES[kind];
}

export const RERUNNABLE: readonly RunKind[] = [
  "deliveryFailed",
  "stepFailed",
  "limit",
  "attention",
  "observe",
  "rejected",
  "expired",
];
// Mock only: the form a run takes (sent, waiting, failed, handed over), from its email's row or reply, and its step states.
