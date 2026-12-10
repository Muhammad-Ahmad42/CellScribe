"use client";

import { displayName, fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { plansFailureToast } from "../lib/plans-failure";
import { leaveForProvider } from "../lib/plans-leave";
import type { PlansWords } from "../lib/plans-words";
import { changePlan, type PlansStore } from "../store/plans-store";

const FIELD = "/plan_id";

type Context = {
  organisationId: string;
  store: PlansStore;
  words: PlansWords;
};

export type ChangeRequest = {
  planId: string;
  planName: string;
  onField: (message: string) => void;
};

export function usePlansWrites({ organisationId, store, words }: Context) {
  const { show } = useToast();
  const change = async (request: ChangeRequest): Promise<boolean> => {
    const { planId, planName, onField } = request;
    const outcome = await changePlan(store, organisationId, {
      plan_id: planId,
    });
    if (!outcome.ok) {
      const { error } = outcome;
      const field = error.fields[FIELD]?.[0];
      if (field) {
        onField(displayName(field));
        return false;
      }
      if (error.kind === "conflict") void store.getState().refresh();
      const retry = () => void change(request);
      const failed = words.toasts.changeFailed;
      show(plansFailureToast(error, failed, words.toasts, retry));
      return false;
    }
    const { result } = outcome;
    if (result.status === "needs_payment" && result.redirect_url) {
      return leaveForProvider(result.redirect_url);
    }
    const plan = displayName(planName);
    show({
      tone: "status",
      message: fillTemplate(words.toasts.changed, { plan }),
    });
    return true;
  };
  return { change };
}
// J18's plan change (J18 §7): done in place with a toast, or on to the provider's page; a refusal is a field message or a toast.
