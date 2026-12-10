"use client";

import { useMemo, useState } from "react";
import { useForm, type UseFormReturn, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import { defaultsOf, typedIn } from "../lib/workspace-form-lib";
import {
  type WorkspaceField,
  workspaceDraftSchema,
  workspaceSchema,
  type WorkspaceValues,
} from "../schemas/create-workspace-schema";
import type { Organisation } from "../schemas/organisation-schema";

const COMBOBOX = "[role=combobox]";

function lowercased(
  form: UseFormReturn<WorkspaceValues>,
  kept: (name: WorkspaceField) => void,
) {
  return {
    onChange: (event: { target: HTMLInputElement }) => {
      const lower = event.target.value.toLowerCase();
      event.target.value = lower;
      form.setValue("mailboxLocalPart", lower);
      kept("mailboxLocalPart");
    },
  };
}

export function useWorkspaceForm(organisation: Organisation, settled: boolean) {
  const baseline = useMemo(() => defaultsOf(organisation), [organisation]);
  const draft = useDraft("workspace", workspaceDraftSchema);
  const [initial] = useState(() => ({ ...baseline, ...draft.saved }));
  const form = useForm<WorkspaceValues>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const current = { ...initial, ...useWatch({ control: form.control }) };
  const typed = Object.keys(typedIn(current, baseline)).length > 0;
  useUnsaved(typed && !settled);
  const kept = (name: WorkspaceField) => {
    form.clearErrors(name);
    draft.keep(typedIn(form.getValues(), baseline));
  };
  const onChange = (name: WorkspaceField) => ({ onChange: () => kept(name) });
  return {
    form,
    current,
    draft,
    focusField: (name: WorkspaceField) =>
      name === "timeZone"
        ? document.querySelector<HTMLElement>(COMBOBOX)?.focus()
        : form.setFocus(name),
    name: form.register("name", onChange("name")),
    operatorName: form.register("operatorName", onChange("operatorName")),
    region: form.register("region", onChange("region")),
    mailbox: form.register("mailboxLocalPart", lowercased(form, kept)),
    setTimeZone(zone: string) {
      form.setValue("timeZone", zone);
      kept("timeZone");
    },
  };
}
// B3's form in React Hook Form over the lib/zod checks: the typed values kept as a draft (P35), held by the guard while they differ.
