"use client";

import { useState } from "react";

import { useToast } from "@/lib/toasts";

import { plansFailureToast } from "../lib/plans-failure";
import { leaveForProvider } from "../lib/plans-leave";
import type { PlansWords } from "../lib/plans-words";
import { type PlansStore, startPayment } from "../store/plans-store";

type Context = {
  organisationId: string;
  store: PlansStore;
  words: PlansWords;
};

export function useCardUpdate({ organisationId, store, words }: Context) {
  const { show } = useToast();
  const [opening, setOpening] = useState(false);
  const open = async (): Promise<void> => {
    setOpening(true);
    const outcome = await startPayment(store, organisationId);
    setOpening(false);
    if (outcome.ok && leaveForProvider(outcome.url)) return;
    const retry = () => void open();
    const failed = words.toasts.cardFailed;
    if (outcome.ok) {
      const action = { label: words.toasts.retry, onAct: retry };
      show({ tone: "alert", message: failed, action });
      return;
    }
    show(plansFailureToast(outcome.error, failed, words.toasts, retry));
  };
  return { opening, open: () => void open() };
}
// J18's "Update card" (J18 §7): a session on the provider's page and the browser sent there; nothing is typed here.
