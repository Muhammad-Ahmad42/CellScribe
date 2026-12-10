"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useConfirmLeave } from "@/lib/unsaved";

import type { OrganisationWords } from "../lib/organisation-words";
import type { SetupCommonWords } from "../lib/setup-words";
import type { Organisation } from "../schemas/organisation-schema";
import type { OrganisationStore } from "../store/organisation-store";
import { useOrganisationForm } from "./use-organisation-form";
import { useOrganisationSave } from "./use-organisation-save";

type DetailsOptions = {
  organisationId: string;
  organisation: Organisation;
  store: OrganisationStore;
  words: OrganisationWords;
  common: SetupCommonWords;
  fromSettings: boolean;
};

export function useOrganisationDetails(options: DetailsOptions) {
  const { organisationId, fromSettings, common } = options;
  const [settled, setSettled] = useState(false);
  const api = useOrganisationForm(options.organisation, settled);
  const save = useOrganisationSave({
    ...options,
    rateLimited: common.rateLimited,
    api,
    onSettled: () => setSettled(true),
  });
  const router = useRouter();
  const confirmLeave = useConfirmLeave();
  const back = async () => {
    if (!(await confirmLeave("leave"))) return;
    if (fromSettings) router.back();
    else router.push(hrefFor("onboarding.welcome", { organisationId }));
  };
  return { api, save, back };
}
// B2's controls (B2 §5): the form, the save and Back, which asks the unsaved-changes guard first and returns to the page it came from.
