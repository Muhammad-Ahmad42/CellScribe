"use client";

import { useRef, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { sendFailureToast } from "../lib/complaint-toast";
import type { ComplaintWords } from "../lib/complaints-words";
import { sendComplaintForApproval } from "../store/complaint-actions";
import type { ComplaintStore } from "../store/complaint-store";

const RELOADS = [403, 404, 412];

export function useComplaintSend(
  store: ComplaintStore,
  workspaceId: string,
  words: ComplaintWords,
  announce: (message: string) => void,
  onSent: () => void,
) {
  const { show } = useToast();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const send = async (): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    const outcome = await sendComplaintForApproval(store, workspaceId);
    busy.current = false;
    setPending(false);
    if (outcome.ok) {
      onSent();
      const place = store.getState().resource.data?.label ?? "";
      show({
        tone: "status",
        message: fillTemplate(words.view.toasts.sent, { place }),
      });
      announce(words.view.announce.sent);
      return;
    }
    const { error } = outcome;
    if (RELOADS.includes(error.status ?? 0)) {
      await store.getState().refresh();
    }
    show(sendFailureToast(words, error, () => void send()));
  };
  return { pending, send };
}
// F8's send for approval (F8 §7): one press, one request, one key; the buttons wait meanwhile and a failure keeps the same key for Retry.
