import * as z from "@/lib/zod";

import type { PlansWords } from "../lib/plans-words";

export interface ChangeValues {
  plan_id: string;
}

export const CHANGE_DEFAULTS: ChangeValues = { plan_id: "" };

export function changeFormSchema(
  words: PlansWords["panel"],
  currentPlanId: string,
) {
  return z.object({
    plan_id: z.string().check(
      z.refine((value) => value !== "", words.missing),
      z.refine((value) => value === "" || value !== currentPlanId, words.same),
    ),
  });
}
// J18's change-plan form (J18 §8): a plan must be chosen, and not the one the organisation is on.
