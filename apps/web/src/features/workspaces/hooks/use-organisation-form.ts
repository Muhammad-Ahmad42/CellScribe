"use client";

import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import { typedIn, valuesOf } from "../lib/organisation-form-lib";
import {
  type OrganisationDetailsValues,
  type OrganisationField,
  organisationDetailsSchema,
  organisationDraftSchema,
} from "../schemas/organisation-details-schema";
import type { Organisation } from "../schemas/organisation-schema";
import { useUntouchedFollow } from "./use-untouched-follow";

const focusSelect = () =>
  document.querySelector<HTMLElement>("[role=combobox]")?.focus();

export function useOrganisationForm(
  organisation: Organisation,
  settled: boolean,
) {
  const baseline = useMemo(() => valuesOf(organisation), [organisation]);
  const draft = useDraft("organisation details", organisationDraftSchema);
  const [initial] = useState(() => ({ ...baseline, ...draft.saved }));
  const form = useForm<OrganisationDetailsValues>({
    resolver: zodResolver(organisationDetailsSchema),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const current = { ...initial, ...useWatch({ control: form.control }) };
  const typed = Object.keys(typedIn(current, baseline));
  useUnsaved(typed.length > 0 && !settled);
  useUntouchedFollow(form, baseline);
  const kept = (name: OrganisationField) => {
    form.clearErrors(name);
    draft.keep(typedIn(form.getValues(), baseline));
  };
  const onChange = (name: OrganisationField) => ({
    onChange: () => kept(name),
  });
  return {
    form,
    current,
    draft,
    focusField: (name: OrganisationField) =>
      name === "country" ? focusSelect() : form.setFocus(name),
    name: form.register("name", onChange("name")),
    kind: form.register("kind", onChange("kind")),
    setCountry(country: string) {
      form.setValue("country", country);
      kept("country");
    },
  };
}
// B2's form over the lib/zod checks: only what the person changed is kept as a draft (P35) and guarded; the rest follows the server.
