"use client";

import { useEffect, useRef, useState } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import { useDraft } from "@/lib/drafts";
import * as z from "@/lib/zod";

const draftSchema = z.record(z.string(), z.unknown());

export function useFreshKeep<V extends FieldValues>(
  form: string,
  methods: UseFormReturn<V>,
  secrets: readonly string[],
) {
  const draft = useDraft(form, draftSchema);
  const [fresh, setFresh] = useState(false);
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !draft.saved) return;
    restored.current = true;
    methods.reset({ ...methods.getValues(), ...draft.saved });
    draft.drop();
  }, [draft, methods]);
  const keep = () => {
    const typed = Object.entries(methods.getValues()).filter(
      ([name]) => !secrets.includes(name),
    );
    draft.keep(Object.fromEntries(typed));
  };
  return { fresh, setFresh, verify: useVerifyAgain(keep) };
}
// Holds J15's fresh-check state: "Verify again" keeps what was typed without the secret, and the form takes it back when it opens again.
