"use client";

import { useState } from "react";
import { type PathValue, useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import { typedIn } from "../lib/start-values";
import {
  type StartField,
  startDraftSchema,
  startSchema,
  type StartValues,
} from "../schemas/start-analysis-schema";

const CONTROL = "input:not([type=hidden]), textarea, button[role=combobox]";

export const focusStartField = (name: StartField) =>
  document
    .querySelector<HTMLElement>(`[data-field="${name}"]`)
    ?.querySelector<HTMLElement>(CONTROL)
    ?.focus();

export function useStartForm(baseline: StartValues, leaving: boolean) {
  const draft = useDraft("start-analysis", startDraftSchema);
  const [initial] = useState<StartValues>(() => ({
    ...baseline,
    ...draft.saved,
  }));
  const form = useForm<StartValues>({
    resolver: zodResolver(startSchema),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const current = { ...initial, ...watched } as StartValues;
  const typed = Object.keys(typedIn(current, baseline)).length > 0;
  useUnsaved(typed && !leaving);
  const keep = () => draft.keep(typedIn(form.getValues(), baseline));
  return {
    form,
    current,
    draft,
    keep,
    focusField: focusStartField,
    set<K extends StartField>(name: K, value: StartValues[K]) {
      form.setValue(name, value as PathValue<StartValues, K>);
      form.clearErrors(name);
      keep();
    },
  };
}

export type StartForm = ReturnType<typeof useStartForm>;
// E2's form in React Hook Form over the lib/zod rules: starting values, the kept draft (P35), and the guard while choices differ.
