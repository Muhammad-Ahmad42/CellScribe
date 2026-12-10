"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type PathValue, useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { useUnsaved } from "@/lib/unsaved";

import { visitResolver } from "../lib/visits-checks";
import type { VisitsFormWords } from "../lib/visits-form-words";
import {
  defaultValues,
  type VisitFormValues,
  visitFormValuesSchema,
} from "../schemas/visits-form-schema";

export const DRAFT_FORM = "field.visits";

export type FormKey = keyof VisitFormValues;

type FormInput = {
  words: VisitsFormWords;
  today: string;
  changeId: string | null;
};

type Draft = ReturnType<typeof useDraft<VisitFormValues>>;

function baselineOf({ words, today, changeId }: FormInput): VisitFormValues {
  if (!changeId) return defaultValues(today);
  const base = defaultValues(today, "change", changeId);
  return { ...base, reason: words.change.reasonFill };
}

function useKeepDraft(draft: Draft, dirty: boolean, text: string) {
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  useEffect(() => {
    if (dirty) held.current.keep(JSON.parse(text) as VisitFormValues);
    else held.current.drop();
  }, [dirty, text]);
}

export function usePlanVisitForm(input: FormInput) {
  const { words, today, changeId } = input;
  const draft = useDraft(DRAFT_FORM, visitFormValuesSchema);
  const baseline = useMemo(() => baselineOf(input), [input]);
  const [initial] = useState(() => {
    const { saved } = draft;
    if (!saved) return baseline;
    return changeId ? { ...saved, kind: "change" as const, changeId } : saved;
  });
  const form = useForm<VisitFormValues>({
    resolver: visitResolver({ today, words }),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const values = { ...initial, ...watched } as VisitFormValues;
  const text = JSON.stringify(values);
  const dirty = text !== JSON.stringify(baseline);
  useUnsaved(dirty);
  useKeepDraft(draft, dirty, text);
  const set = <K extends FormKey>(field: K, value: VisitFormValues[K]) => {
    form.setValue(field, value as PathValue<VisitFormValues, K>, {
      shouldDirty: true,
    });
    form.clearErrors(field);
  };
  return { form, values, set, dirty, dropDraft: draft.drop };
}
// K13's plan form in React Hook Form (K13 §7): its draft restored on open (P35), kept while it differs, and the unsaved-changes guard.
