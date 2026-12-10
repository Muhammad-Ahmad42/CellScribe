"use client";

import { type RefObject, useState } from "react";

import { fillTemplate } from "@/lib/format";
import type { AppError } from "@/lib/errors";
import { type ToastInput, useToast } from "@/lib/toasts";

import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import { rerunRun } from "../store/agent-run-actions";
import type { AgentRunStore } from "../store/agent-run-store";

export function rerunFailureToast(
  words: RunWords["toasts"],
  replies: ReplyWords["toasts"],
  error: AppError,
  retry: () => void,
): ToastInput {
  if (error.status === 409) return { tone: "status", message: words.changed };
  if (error.kind === "permission") {
    return { tone: "alert", message: words.forbidden };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(replies.rateLimited, { seconds });
    return { tone: "alert", message, retryAfter: seconds };
  }
  const cause = replies.causes[error.cause ?? "server"];
  return {
    tone: "alert",
    message: fillTemplate(words.failed, { cause }),
    action: { label: replies.retry, onAct: retry },
  };
}

export function useRunRerun(
  store: AgentRunStore,
  workspaceId: string,
  words: RunWords,
  replies: ReplyWords,
  focusRef: RefObject<HTMLElement | null>,
) {
  const [rerunning, setRerunning] = useState(false);
  const { show } = useToast();
  const rerun = async () => {
    setRerunning(true);
    const outcome = await rerunRun(store, workspaceId);
    setRerunning(false);
    if (outcome.ok) {
      requestAnimationFrame(() => focusRef.current?.focus());
      return;
    }
    if (outcome.error.status === 409) void store.getState().refresh();
    const retry = () => void rerun();
    show(rerunFailureToast(words.toasts, replies.toasts, outcome.error, retry));
  };
  return { rerunning, rerun: () => void rerun() };
}
// F3's run again (F3 §7): one request per press, its key kept for Retry, a toast for each failure, focus to the steps once it starts.
