"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import type { IntegrationsWords } from "../lib/integrations-words";
import {
  CONNECT_DEFAULTS,
  type ConnectValues,
  connectFormSchema,
} from "../schemas/integrations-form-schema";
import type { IntegrationKindOption } from "../schemas/integrations-schema";

export function useConnectForm(
  words: IntegrationsWords["connect"],
  options: readonly IntegrationKindOption[],
) {
  const [initial] = useState(CONNECT_DEFAULTS);
  const resolver = useMemo(
    () => zodResolver(connectFormSchema(words, options)),
    [words, options],
  );
  const methods = useForm<ConnectValues>({
    resolver,
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  useUnsaved(methods.formState.isDirty);
  return methods;
}
// J15's connect form state (J15 §8): React Hook Form with its checks, and the unsaved-changes guard held while it differs.
