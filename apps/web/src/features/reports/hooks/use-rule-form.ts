"use client";

import { useState } from "react";
import { type PathValue, useForm, useWatch } from "react-hook-form";

import { useUnsaved } from "@/lib/unsaved";

import { checkRule, resolverOf } from "../lib/schedules-checks";
import type { SchedulesWords } from "../lib/schedules-words";
import {
  changedFields,
  ruleDefaults,
  ruleRequest,
  type RuleValues,
  ruleValuesOf,
} from "../schemas/schedules-form-schema";
import type { AlertRule } from "../schemas/schedules-schema";

export type RuleKey = keyof RuleValues;

type RuleContext = { unitOf: (slot: string) => string | null };

export function useRuleForm(
  held: AlertRule | null,
  words: SchedulesWords,
  unitOf: (slot: string) => string | null,
) {
  const [initial] = useState(() =>
    held ? ruleValuesOf(held) : ruleDefaults(),
  );
  const form = useForm<RuleValues, RuleContext>({
    resolver: (values, context, options) =>
      resolverOf((next: RuleValues) =>
        checkRule(next, context?.unitOf(next.slot) ?? null, words),
      )(values, context, options),
    context: { unitOf },
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const values = { ...initial, ...watched } as RuleValues;
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  useUnsaved(dirty);
  const set = <K extends RuleKey>(field: K, value: RuleValues[K]) => {
    form.setValue(field, value as PathValue<RuleValues, K>, {
      shouldDirty: true,
    });
    form.clearErrors(field);
  };
  const bodyOf = (next: RuleValues) => {
    const body = ruleRequest(next);
    return held ? changedFields(ruleRequest(initial), body) : body;
  };
  return { form, values, set, dirty, bodyOf };
}
// J12's alert rule form in React Hook Form (J12 §6): the held rule or the defaults, the limit checked in its KPI's unit, and the guard.
