"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import {
  draftOf,
  sameValues,
  ssoDraftSchema,
  valuesOf,
} from "../schemas/sso-form-schema";
import { type SsoValues, ssoValuesSchema } from "../schemas/sso-rules";
import type { SsoSettings } from "../schemas/sso-schema";

export const SSO_DRAFT = "admin.sso";

function useValues(settings: SsoSettings, initial: SsoValues) {
  const resolver = useMemo(
    () => zodResolver(ssoValuesSchema(settings.secret_set)),
    [settings.secret_set],
  );
  const form = useForm<SsoValues>({
    resolver,
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const watched = useWatch({ control: form.control });
  const values: SsoValues = {
    ...initial,
    ...watched,
    mappings: (watched.mappings ?? initial.mappings).map((row) => ({
      group: row?.group ?? "",
      role: row?.role ?? "",
      workspace_id: row?.workspace_id ?? "",
    })),
  };
  return { form, values };
}

export function useSsoForm(settings: SsoSettings) {
  const draft = useDraft(SSO_DRAFT, ssoDraftSchema);
  const baseline = useMemo(() => valuesOf(settings), [settings]);
  const [initial] = useState<SsoValues>(() => ({
    ...baseline,
    ...draft.saved,
  }));
  const [replacing, setReplacing] = useState(false);
  const { form, values } = useValues(settings, initial);
  const changed = !sameValues(values, baseline);
  const dirty = changed || values.client_secret !== "";
  useUnsaved(dirty);
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  const snapshot = JSON.stringify(draftOf(values));
  useEffect(() => {
    if (changed) held.current.keep(draftOf(form.getValues()));
    else held.current.drop();
  }, [snapshot, changed, form]);
  const settle = (next: SsoSettings) => {
    form.reset(valuesOf(next));
    setReplacing(false);
  };
  return {
    form,
    values,
    dirty,
    replacing,
    setReplacing,
    settle,
    keepDraft: () => held.current.keep(draftOf(form.getValues())),
    dropDraft: () => held.current.drop(),
  };
}

export type SsoForm = ReturnType<typeof useSsoForm>;
// J5's form in React Hook Form (J5 §7, §12): the saved values first, a draft without the secret, the guard held while it differs.
