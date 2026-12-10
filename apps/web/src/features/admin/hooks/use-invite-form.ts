"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Resolver,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { issuesToErrors } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import { checkPeople } from "../lib/invite-checks";
import { offered } from "../lib/invite-rows";
import type { MembershipOptions } from "../schemas/invitation-schema";
import {
  emptyPerson,
  inviteDraftSchema,
  type InviteValues,
} from "../schemas/invite-people-schema";
import { useOfferedWorkspaces } from "./use-offered-workspaces";

export function useInviteForm(
  workspaceId: string | null,
  options: MembershipOptions | null,
) {
  const draft = useDraft("invite-people", inviteDraftSchema);
  const baseline = useMemo<InviteValues>(
    () => ({ people: [emptyPerson(offered(workspaceId, options))] }),
    [workspaceId, options],
  );
  const [initial] = useState<InviteValues>(() => draft.saved ?? baseline);
  const held = useRef({ options, draft });
  useEffect(() => {
    held.current = { options, draft };
  });
  const resolver: Resolver<InviteValues> = (values) => {
    const issues = checkPeople(values, held.current.options);
    if (!issues.length) return { values, errors: {} };
    return { values: {}, errors: issuesToErrors<InviteValues>(issues) };
  };
  const form = useForm<InviteValues>({
    resolver,
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const array = useFieldArray({ control: form.control, name: "people" });
  const people = useWatch({ control: form.control, name: "people" });
  const current = { people: people ?? [] };
  const text = JSON.stringify(current);
  const dirty = text !== JSON.stringify(baseline);
  useUnsaved(dirty);
  useEffect(() => {
    const { draft: kept } = held.current;
    if (dirty) kept.keep(JSON.parse(text) as InviteValues);
    else kept.drop();
  }, [dirty, text]);
  useOfferedWorkspaces(form, options);
  return { form, array, current, draft };
}
// O12's form in React Hook Form: its rows a field array, a kept draft restored on open (P35), and the guard held while the rows differ.
