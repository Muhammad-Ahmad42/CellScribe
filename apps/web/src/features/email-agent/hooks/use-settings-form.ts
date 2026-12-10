"use client";

import { useEffect, useRef, useState } from "react";
import {
  type DefaultValues,
  type FieldValues,
  useForm,
  useWatch,
} from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";
import type * as z from "@/lib/zod";

type Parser<T> = {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
};

interface FormSetup<T extends FieldValues> {
  draftName: string | null;
  schema: z.ZodMiniType<T, T> & Parser<T>;
  saved: T;
}

const same = (one: unknown, other: unknown) =>
  JSON.stringify(one) === JSON.stringify(other);

export function useSettingsForm<T extends FieldValues>(setup: FormSetup<T>) {
  const { draftName, schema, saved } = setup;
  const draft = useDraft(draftName, schema);
  const [initial] = useState<T>(() => draft.saved ?? saved);
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: initial as DefaultValues<T>,
    reValidateMode: "onSubmit",
    shouldFocusError: true,
  });
  const values = useWatch({ control: form.control });
  const dirty = !same(values, saved);
  useUnsaved(dirty);
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  useEffect(() => {
    if (dirty) held.current.keep(values as T);
    else held.current.drop();
  }, [dirty, values]);
  const settle = (next: T) => {
    held.current.drop();
    form.reset(next);
  };
  return { form, dirty, settle };
}
// A J10 form in React Hook Form (J10 §6): changed while it differs from what is saved, guarded, its draft kept meanwhile (P35).
