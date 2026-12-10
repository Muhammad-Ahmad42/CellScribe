"use client";

import { useQueryStates } from "nuqs";
import { useEffect, useEffectEvent, useState } from "react";

import { useToast } from "@/lib/toasts";

import { PLANS_QUERY, type PaymentReturn } from "../lib/plans-query";
import type { PlansWords } from "../lib/plans-words";
import type { PlansStore } from "../store/plans-store";

type Return = { store: PlansStore; words: PlansWords };

const methodOf = (store: PlansStore) =>
  JSON.stringify(
    store.getState().resource.data?.subscription?.payment_method ?? null,
  );

export function usePlansReturn({ store, words }: Return) {
  const { show } = useToast();
  const [query, setQuery] = useQueryStates(PLANS_QUERY, { history: "replace" });
  const [held, setHeld] = useState<PaymentReturn | null>(null);
  const { payment } = query;
  if (payment && payment !== held) setHeld(payment);
  const settle = useEffectEvent(async (mark: PaymentReturn) => {
    void setQuery({ payment: null });
    if (mark === "cancelled") return;
    const known = store.getState().resource.data !== null;
    const before = methodOf(store);
    await store.getState().refresh();
    const changed = known && methodOf(store) !== before;
    const { cardUpdated, cardChecked } = words.toasts;
    show({ tone: "status", message: changed ? cardUpdated : cardChecked });
  });
  useEffect(() => {
    if (payment) void settle(payment);
  }, [payment]);
  return {
    notChanged: held === "cancelled",
    period: query.period,
    setPeriod: (period: string) => void setQuery({ period }),
  };
}
// J18's return from the payment page (J18 §7): "Card updated" only if the card changed, else a neutral line.
