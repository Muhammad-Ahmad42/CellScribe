"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListChange } from "../schemas/recipient-list-admin-schema";
import type { ListViewControls } from "./use-recipient-list-view";

type Busy = "approve" | "withdraw" | null;
type Failure = {
  error: AppError;
  list: string;
  line: string;
  retry: () => void;
};

function useDecisionFailure(view: ListViewControls, words: RecipientListWords) {
  const { show } = useToast();
  const session = useSessionActions();
  return ({ error, list, line, retry }: Failure) => {
    const { toasts, banners } = words;
    if (error.status === 409) {
      show({
        tone: "status",
        message: fillTemplate(toasts.alreadyDecided, { list }),
      });
      return void view.retry();
    }
    if (error.kind === "permission") {
      show({ tone: "alert", message: toasts.forbidden });
      void session.refresh();
      return void view.retry();
    }
    const seconds = error.retryAfter ?? 0;
    const message =
      error.kind === "rate_limited"
        ? fillTemplate(banners.rateLimited, { seconds })
        : line;
    show({
      tone: "alert",
      message,
      action: { label: words.retry, onAct: retry },
    });
  };
}

export function useRecipientListDecide(
  view: ListViewControls,
  words: RecipientListWords,
  onApproved: (change: ListChange) => void,
) {
  const { show } = useToast();
  const fail = useDecisionFailure(view, words);
  const [busy, setBusy] = useState<Busy>(null);
  const { toasts } = words;
  const run = async (
    kind: Exclude<Busy, null>,
    change: ListChange,
    call: () => Promise<WriteOutcome<unknown>>,
  ) => {
    if (busy) return;
    setBusy(kind);
    const outcome = await call();
    setBusy(null);
    const [list, approving] = [change.list_name, kind === "approve"];
    if (outcome.ok) {
      const done = approving ? toasts.approved : toasts.withdrawn;
      show({ tone: "status", message: fillTemplate(done, { list }) });
      return approving ? onApproved(change) : undefined;
    }
    const line = approving ? toasts.decisionFailed : toasts.withdrawFailed;
    const retry = () => void run(kind, change, call);
    fail({ error: outcome.error, list, line, retry });
  };
  const approve = (change: ListChange) =>
    run("approve", change, () =>
      view.decide(change.approval.id, {
        decision: "approved",
        content_hash: change.content_hash,
      }),
    );
  const withdraw = (change: ListChange) =>
    run("withdraw", change, () => view.withdraw(change.id));
  return { busy, approve, withdraw };
}
// J11's approve and withdraw (J11 §7, §8): one request at a time, the success toast, 409 and 403 reloading, else Retry with the same key.
