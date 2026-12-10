"use client";

import { type FormEvent, useState } from "react";
import type { FieldErrors } from "react-hook-form";

import { useFocusWhenIdle } from "@/lib/forms";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import type { Banner } from "../lib/apply-failure";
import { runCreate } from "../lib/workspace-create-flow";
import { WORKSPACE_FIELDS } from "../lib/workspace-form-lib";
import type { WorkspaceFormWords } from "../lib/workspace-form-words";
import type { WorkspaceValues } from "../schemas/create-workspace-schema";
import type { WorkspaceCreated } from "../schemas/organisation-schema";
import type { WorkspaceCreateStore } from "../store/workspace-create-store";
import { useBusy } from "./use-busy";
import type { useWorkspaceForm } from "./use-workspace-form";

type CreateOptions = {
  organisationId: string;
  store: WorkspaceCreateStore;
  words: WorkspaceFormWords;
  rateLimited: string;
  api: ReturnType<typeof useWorkspaceForm>;
  onCreated: (created: WorkspaceCreated) => void;
};

function focusFirst(
  api: CreateOptions["api"],
  errors: FieldErrors<WorkspaceValues>,
) {
  const first = WORKSPACE_FIELDS.find((name) => errors[name]);
  if (first) api.focusField(first);
}

export function useWorkspaceCreate(options: CreateOptions) {
  const { api } = options;
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const { busy, isBusy, setBusy } = useBusy();
  const [banner, setBanner] = useState<Banner | null>(null);
  const context = {
    ...options,
    setBusy,
    setBanner,
    toast: (message: string) => show({ tone: "alert", message }),
    setError: (field: Parameters<typeof api.focusField>[0], message: string) =>
      api.form.setError(field, { message }),
    focus: useFocusWhenIdle(busy, api.focusField),
    async finish(created: WorkspaceCreated) {
      api.draft.drop();
      await refresh();
      options.onCreated(created);
    },
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(
      (values) => (isBusy() ? undefined : runCreate(context, values)),
      (errors) => focusFirst(api, errors),
    )(event);
  return { busy, banner, submit };
}
// B3's creation (B3 §7): the state it sets, the finish that refreshes /v1/me and hands the new workspace on, and the submit.
