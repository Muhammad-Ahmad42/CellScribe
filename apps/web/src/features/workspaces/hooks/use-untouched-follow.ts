"use client";

import { useEffect, useRef } from "react";
import type { UseFormReturn } from "react-hook-form";

import { FIELD_ORDER } from "../lib/organisation-form-lib";
import type { OrganisationDetailsValues } from "../schemas/organisation-details-schema";

export function useUntouchedFollow(
  form: UseFormReturn<OrganisationDetailsValues>,
  baseline: OrganisationDetailsValues,
) {
  const loaded = useRef(baseline);
  useEffect(() => {
    const before = loaded.current;
    loaded.current = baseline;
    for (const field of FIELD_ORDER) {
      if (before[field] === baseline[field]) continue;
      if (form.getValues(field) === before[field]) {
        form.setValue(field, baseline[field]);
      }
    }
  }, [form, baseline]);
}
// Fields the person has not touched follow the server's newest values, so a save after a conflict reverts nobody's change (B2 §8).
