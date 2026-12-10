"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import type { PlansWords } from "../lib/plans-words";
import {
  CHANGE_DEFAULTS,
  type ChangeValues,
  changeFormSchema,
} from "../schemas/plans-form-schema";

export function useChangePlanForm(
  words: PlansWords["panel"],
  currentPlanId: string,
) {
  const resolver = useMemo(
    () => zodResolver(changeFormSchema(words, currentPlanId)),
    [words, currentPlanId],
  );
  const methods = useForm<ChangeValues>({
    resolver,
    defaultValues: CHANGE_DEFAULTS,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  useUnsaved(methods.formState.isDirty);
  return methods;
}
// J18's change-plan form state (J18 §8): React Hook Form with its two checks, and the unsaved-changes guard held while a plan is chosen.
