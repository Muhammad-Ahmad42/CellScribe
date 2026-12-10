"use client";

import { useEffect, useRef, useState } from "react";
import { type PathValue, useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { useUnsaved } from "@/lib/unsaved";

import { registerResolver } from "../lib/changes-checks";
import type { ChangesWords } from "../lib/changes-words";
import {
  type RegisterField,
  registerDefaults,
  type RegisterValues,
  registerValuesSchema,
} from "../schemas/changes-register-schema";

export const REGISTER_DRAFT = "changes.register";

const BASELINE = registerDefaults("", "");
const BASELINE_TEXT = JSON.stringify(BASELINE);

export function useChangesRegisterForm(words: ChangesWords) {
  const draft = useDraft(REGISTER_DRAFT, registerValuesSchema);
  const [initial] = useState(() => draft.saved ?? BASELINE);
  const form = useForm<RegisterValues>({
    resolver: registerResolver(words.problems),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const values = { ...initial, ...watched } as RegisterValues;
  const text = JSON.stringify(values);
  const dirty = text !== BASELINE_TEXT;
  useUnsaved(dirty);
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  useEffect(() => {
    if (dirty) held.current.keep(JSON.parse(text) as RegisterValues);
    else held.current.drop();
  }, [dirty, text]);
  const set = <K extends RegisterField>(field: K, value: RegisterValues[K]) => {
    form.setValue(field, value as PathValue<RegisterValues, K>, {
      shouldDirty: true,
    });
    form.clearErrors(field);
  };
  return { form, values, set, dirty, dropDraft: () => draft.drop() };
}

export type RegisterForm = ReturnType<typeof useChangesRegisterForm>;
// D9's register form in React Hook Form (D9 §7): a kept draft fills it (P35), the guard is held while it differs, each change is kept.
