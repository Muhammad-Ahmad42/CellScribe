"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";

import type { ServiceHealthWords } from "../lib/service-health-words";
import {
  GRANT_DEFAULTS,
  grantDraftSchema,
  grantFormSchema,
  type GrantValues,
} from "../schemas/support-grant-form-schema";

export const GRANT_DRAFT = "support-grant";

export function useGrantDraft() {
  return useDraft(GRANT_DRAFT, grantDraftSchema);
}

export function useGrantForm(form: ServiceHealthWords["form"]) {
  const draft = useGrantDraft();
  const [initial] = useState<GrantValues>(() => draft.saved ?? GRANT_DEFAULTS);
  const resolver = useMemo(() => zodResolver(grantFormSchema(form)), [form]);
  const methods = useForm<GrantValues>({
    resolver,
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const [mfa, setMfa] = useState(false);
  const verify = useVerifyAgain(() => draft.keep(methods.getValues()));
  return { methods, mfa, setMfa, verify, dropDraft: () => draft.drop() };
}
// J21's grant form state (J21 §8): React Hook Form with its checks, and "Verify again", which keeps the choices for the return.
