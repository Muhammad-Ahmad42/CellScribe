"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { FieldErrors } from "react-hook-form";

import { hrefFor } from "@/lib/navigation";
import { useFocusWhenIdle } from "@/lib/forms";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import type { Banner } from "../lib/apply-failure";
import { FIELD_ORDER } from "../lib/organisation-form-lib";
import type { OrganisationWords } from "../lib/organisation-words";
import { runSave } from "../lib/organisation-save-flow";
import type { OrganisationDetailsValues } from "../schemas/organisation-details-schema";
import type { Organisation } from "../schemas/organisation-schema";
import type { OrganisationStore } from "../store/organisation-store";
import { useBusy } from "./use-busy";
import type { useOrganisationForm } from "./use-organisation-form";

type SaveOptions = {
  organisationId: string;
  organisation: Organisation;
  store: OrganisationStore;
  words: OrganisationWords;
  rateLimited: string;
  fromSettings: boolean;
  api: ReturnType<typeof useOrganisationForm>;
  onSettled: () => void;
};

function focusFirst(
  api: SaveOptions["api"],
  errors: FieldErrors<OrganisationDetailsValues>,
) {
  const first = FIELD_ORDER.find((name) => errors[name]);
  if (first) api.focusField(first);
}

export function useOrganisationSave(options: SaveOptions) {
  const { organisationId, words, api } = options;
  const router = useRouter();
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const { busy, isBusy, setBusy } = useBusy();
  const [saved, setSaved] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const finish = async () => {
    api.draft.drop();
    await refresh();
    setSaved(true);
    if (options.fromSettings) {
      setBusy(false);
      show({ tone: "status", message: words.saved });
      return;
    }
    options.onSettled();
    router.push(hrefFor("onboarding.createWorkspace", { organisationId }));
  };
  const context = {
    ...options,
    setBusy,
    setBanner,
    finish,
    toast: (message: string) => show({ tone: "alert", message }),
    setError: (field: Parameters<typeof api.focusField>[0], message: string) =>
      api.form.setError(field, { message }),
    focus: useFocusWhenIdle(busy, api.focusField),
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    api.form.handleSubmit(
      (values) => (isBusy() ? undefined : runSave(context, values)),
      (errors) => focusFirst(api, errors),
    )(event);
  return { busy, saved, banner, submit };
}
// B2's save (B2 §7): the state a save sets, the finish that refreshes /v1/me and opens Create workspace, and the submit.
