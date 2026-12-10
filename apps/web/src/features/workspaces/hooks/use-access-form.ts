"use client";

import { useEffect, useMemo, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@/lib/forms";
import { useRead } from "@/lib/reads";
import { useUnsaved } from "@/lib/unsaved";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import {
  type AddMemberValues,
  addMemberSchema,
  emptyAddMember,
} from "../schemas/add-member-schema";
import {
  accessOptionsSource,
  candidatesSource,
} from "../store/memberships-store";

export function useAccessForm(
  organisationId: string,
  workspace: string | null,
  words: WorkspaceAccessWords["form"],
) {
  const resolver = useMemo(
    () => zodResolver<AddMemberValues>(addMemberSchema(words.errors)),
    [words.errors],
  );
  const form = useForm<AddMemberValues>({
    resolver,
    defaultValues: emptyAddMember(workspace),
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const chosen = useWatch({ control: form.control, name: "workspaceId" });
  const options = useRead(accessOptionsSource(organisationId));
  const people = useRead(
    candidatesSource(organisationId, chosen || "none"),
    Boolean(chosen),
  );
  const held = useRef(chosen);
  useEffect(() => {
    if (held.current === chosen) return;
    held.current = chosen;
    form.setValue("personId", "");
    form.setValue("role", "");
  }, [chosen, form]);
  useUnsaved(form.formState.isDirty);
  const space = options.resource.data?.workspaces.find(
    ({ id }) => id === chosen,
  );
  return { form, chosen, options, people, space: space ?? null };
}

export type AccessForm = ReturnType<typeof useAccessForm>;
// I2's add form in React Hook Form (I2 §4): the workspaces and roles, the people the chosen workspace can take, the guard while it differs.
