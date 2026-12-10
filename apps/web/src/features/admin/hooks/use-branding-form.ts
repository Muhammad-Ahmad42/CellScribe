"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import {
  brandingDraftSchema,
  type BrandingValues,
  brandingValuesSchema,
} from "../schemas/branding-schema";

export const BRANDING_DRAFT = "admin.branding";

export function useBrandingForm(savedName: string, fileChosen: boolean) {
  const draft = useDraft(BRANDING_DRAFT, brandingDraftSchema);
  const [initial] = useState<BrandingValues>(() => ({
    name: draft.saved?.name ?? savedName,
  }));
  const form = useForm<BrandingValues>({
    resolver: zodResolver(brandingValuesSchema),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const name = useWatch({ control: form.control, name: "name" }) ?? "";
  const nameChanged = name.trim() !== savedName.trim();
  const dirty = nameChanged || fileChosen;
  useUnsaved(dirty);
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  useEffect(() => {
    if (nameChanged) held.current.keep({ name });
    else held.current.drop();
  }, [nameChanged, name]);
  return {
    form,
    name,
    nameChanged,
    dirty,
    dropDraft: () => held.current.drop(),
  };
}
// J20's name in React Hook Form (J20 §9): its draft kept while it differs (P35), the guard held while the name or a chosen file is unsaved.
