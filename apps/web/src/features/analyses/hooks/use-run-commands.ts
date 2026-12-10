"use client";

import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ProgressWords } from "../lib/progress-words";
import { cancelRun, retryRun, type RunStore } from "../store/run-actions";
import { runSource } from "../store/run-store";

export const STOPPING_ID = "run-stopping";
export const stepId = (key: string) => `run-step-${key}`;

const CONFLICT = 409;

type Show = ReturnType<typeof useToast>["show"];

type Context = {
  store: RunStore;
  workspaceId: string;
  runId: string;
  show: Show;
  retryLabel: string;
};

function focusLater(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

async function perform(
  context: Context,
  act: "cancel" | "retry",
  after: { focus: string; failed: string },
): Promise<void> {
  const { store, workspaceId, runId, show, retryLabel } = context;
  const send = act === "cancel" ? cancelRun : retryRun;
  const outcome = await send(store, workspaceId, runId);
  if (outcome.ok) return focusLater(after.focus);
  const { error } = outcome;
  if (error.status === CONFLICT) return void store.getState().refresh();
  show({
    tone: "alert",
    message: after.failed,
    action: {
      label: retryLabel,
      onAct: () => void perform(context, act, after),
    },
    retryAfter: error.retryAfter ?? undefined,
  });
}

export function useRunCommands(
  workspaceId: string,
  runId: string,
  words: ProgressWords,
) {
  const source = runSource(workspaceId, runId);
  const store = useScopedStore(source.key, source.create);
  const { show } = useToast();
  const retryLabel = words.toasts.retry;
  const context = { store, workspaceId, runId, show, retryLabel };
  return {
    cancel: () =>
      perform(context, "cancel", {
        focus: STOPPING_ID,
        failed: words.toasts.cancelFailed,
      }),
    retry: (key: string) =>
      perform(context, "retry", {
        focus: stepId(key),
        failed: words.toasts.retryFailed,
      }),
    refresh: () => void store.getState().refresh(),
  };
}
// E5's commands (E5 §7): cancel and retry through the run's store; a 409 reads the run again, any other failure is a toast with Retry.
