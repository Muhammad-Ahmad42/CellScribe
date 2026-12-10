"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import type { IntegrationsWords } from "../lib/integrations-words";
import {
  KEY_DEFAULTS,
  type KeyLimits,
  type KeyValues,
  keyFormSchema,
} from "../schemas/api-key-form-schema";

export function useCreateKeyForm(
  words: IntegrationsWords["create"],
  limits: KeyLimits,
) {
  const [initial] = useState(KEY_DEFAULTS);
  const { today, maxDays } = limits;
  const resolver = useMemo(
    () => zodResolver(keyFormSchema(words, { today, maxDays })),
    [words, today, maxDays],
  );
  const methods = useForm<KeyValues>({
    resolver,
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  useUnsaved(methods.formState.isDirty);
  return methods;
}
// J15's create-key form state (J15 §8): React Hook Form with its checks, and the unsaved-changes guard held while it differs.
