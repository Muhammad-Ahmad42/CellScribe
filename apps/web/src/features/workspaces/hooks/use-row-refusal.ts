"use client";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import type { AppError } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { refusalOf } from "../lib/workspace-access-errors";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

type RowRefusalInput = {
  words: WorkspaceAccessWords;
  access: AccessWords;
  reload: () => void;
  onChanged: () => void;
  onMfa: () => void;
};

export function useRowRefusal(input: RowRefusalInput) {
  const { words, access, reload, onChanged, onMfa } = input;
  const { show } = useToast();
  const { refresh } = useSessionActions();
  return (error: AppError, failedTitle: string, retry: () => void) => {
    const refusal = refusalOf(error);
    if (refusal === "mfa") {
      onMfa();
    } else if (refusal === "changed") {
      onChanged();
      reload();
    } else if (refusal === "lastAdmin") {
      show({ tone: "alert", message: error.detail ?? error.title });
    } else if (refusal === "ended") {
      show({ tone: "status", message: words.toasts.ended });
      reload();
    } else if (refusal === "forbidden") {
      show({ tone: "alert", message: words.toasts.forbidden });
      void refresh();
    } else if (error.kind === "rate_limited") {
      const retryAfter = error.retryAfter ?? undefined;
      show({ tone: "alert", message: causeLine(error, access), retryAfter });
    } else {
      const message = `${failedTitle} ${causeLine(error, access)}`;
      const action = { label: words.toasts.retry, onAct: retry };
      show({ tone: "alert", message, action });
    }
  };
}
// What a failed role change or removal shows (I2 §8): the fresh check, the changed-since banner, the API's reason, a toast, or Retry.
