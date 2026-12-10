import type { RefObject } from "react";

import { sendIsHeld } from "@/lib/external-sends";
import type { WriteOutcome } from "@/lib/store";
import type { ToastInput } from "@/lib/toasts";

import { type BoundDecision, stillBound } from "../lib/bound-decision";
import { replyFailureToast } from "../lib/decision-toast";
import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { decideReply } from "../store/reply-actions";
import type { ReplyStore } from "../store/reply-store";

export interface DecisionContext {
  store: ReplyStore;
  workspaceId: string;
  toasts: ReplyWords["toasts"];
  banner: RefObject<HTMLDivElement | null>;
  show: (toast: ToastInput) => void;
  setSent: (bound: BoundDecision | null) => void;
  setChanged: (changed: boolean) => void;
}

const RELOADS = [403, 404, 409, 412];

const current = ({ store }: DecisionContext) =>
  store.getState().resource.data ?? null;

export async function decideBound(
  context: DecisionContext,
  bound: BoundDecision,
): Promise<WriteOutcome<Reply>> {
  context.setSent(bound);
  const outcome = await decideReply(context.store, context.workspaceId, bound);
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

function retry(context: DecisionContext, bound: BoundDecision) {
  if (stillBound(current(context), bound)) void approveBound(context, bound);
  else context.setChanged(true);
}

export async function approveBound(
  context: DecisionContext,
  bound: BoundDecision,
): Promise<void> {
  const kind = current(context)?.kind ?? "external_reply";
  if (sendIsHeld(kind)) return;
  const outcome = await decideBound(context, bound);
  if (outcome.ok) return;
  const toast = replyFailureToast(context.toasts, outcome.error, () =>
    retry(context, bound),
  );
  if (toast) context.show(toast);
}
// Sends exactly what was bound at the press, and Retry sends the same again: if the reply changed meanwhile, the banner shows instead.
