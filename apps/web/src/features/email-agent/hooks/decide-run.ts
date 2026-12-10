import type { RefObject } from "react";

import { sendIsHeld } from "@/lib/external-sends";
import type { WriteOutcome } from "@/lib/store";
import type { ToastInput } from "@/lib/toasts";

import type { BoundDecision } from "../lib/bound-decision";
import { replyFailureToast } from "../lib/decision-toast";
import type { ReplyWords } from "../lib/reply-words";
import { runStillBound } from "../lib/run-bound";
import type { AgentRun } from "../schemas/agent-run-schema";
import { decideRun } from "../store/agent-run-actions";
import type { AgentRunStore } from "../store/agent-run-store";

export interface RunDecisionContext {
  store: AgentRunStore;
  workspaceId: string;
  toasts: ReplyWords["toasts"];
  banner: RefObject<HTMLDivElement | null>;
  show: (toast: ToastInput) => void;
  setSent: (bound: BoundDecision | null) => void;
  setChanged: (changed: boolean) => void;
}

const RELOADS = [403, 404, 409, 412];

const current = ({ store }: RunDecisionContext) =>
  store.getState().resource.data ?? null;

export async function decideRunBound(
  context: RunDecisionContext,
  bound: BoundDecision,
): Promise<WriteOutcome<AgentRun>> {
  context.setSent(bound);
  const outcome = await decideRun(context.store, context.workspaceId, bound);
  if (outcome.ok) {
    context.setChanged(false);
    requestAnimationFrame(() => context.banner.current?.focus());
    return outcome;
  }
  context.setSent(null);
  context.setChanged(outcome.error.status === 412);
  if (RELOADS.includes(outcome.error.status ?? 0)) {
    await context.store.getState().refresh();
  }
  return outcome;
}

function retry(context: RunDecisionContext, bound: BoundDecision) {
  if (runStillBound(current(context), bound))
    void approveRunBound(context, bound);
  else context.setChanged(true);
}

export async function approveRunBound(
  context: RunDecisionContext,
  bound: BoundDecision,
): Promise<void> {
  const kind = current(context)?.draft?.kind ?? "external_reply";
  if (sendIsHeld(kind)) return;
  const outcome = await decideRunBound(context, bound);
  if (outcome.ok) return;
  const toast = replyFailureToast(context.toasts, outcome.error, () =>
    retry(context, bound),
  );
  if (toast) context.show(toast);
}
// Sends exactly what was bound at the press on F3, and Retry sends the same again; if the run changed meanwhile, the banner shows instead.
