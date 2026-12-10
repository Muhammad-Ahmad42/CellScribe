"use client";

import { type AppError, needsFreshCheck } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import {
  type FieldMessage,
  type WriteKind,
  writeFailureOf,
} from "../lib/integrations-failure";
import type { IntegrationsWords } from "../lib/integrations-words";

type Place = {
  kind: WriteKind;
  subject: string;
  retry: () => void;
  onFields?: (fields: FieldMessage[]) => void;
  onGone?: () => void;
  onFresh?: () => void;
};

export function useIntegrationFailure(words: IntegrationsWords) {
  const { show } = useToast();
  const { refresh } = useSessionActions();
  return (error: AppError, place: Place) => {
    if (needsFreshCheck(error) && place.onFresh) return place.onFresh();
    const failure = writeFailureOf(error, place.kind, words, place.subject);
    if (failure.to === "fields" && place.onFields) {
      return place.onFields(failure.fields);
    }
    if (failure.to === "gone") {
      show({ tone: "status", message: failure.message });
      return place.onGone?.();
    }
    if (error.kind === "permission") void refresh();
    const message =
      failure.to === "toast" ? failure.message : words.toasts.server;
    const retry = failure.to === "toast" && failure.retry;
    const seconds = failure.to === "toast" ? failure.seconds : undefined;
    const action = retry
      ? { label: words.toasts.retry, onAct: place.retry }
      : undefined;
    show({ tone: "alert", message, action, retryAfter: seconds });
  };
}
// Places a refused J15 write: field messages, the gone toast, or an alert toast with Retry or the wait.
