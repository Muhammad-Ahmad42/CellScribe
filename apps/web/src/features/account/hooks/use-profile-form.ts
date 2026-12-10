"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useDraft } from "@/lib/drafts";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import {
  type ProfileValues,
  profileDraftSchema,
  profileValuesSchema,
} from "../schemas/profile-schema";

export const PROFILE_DRAFT = "account.profile";

export function useProfileForm(savedName: string) {
  const draft = useDraft(PROFILE_DRAFT, profileDraftSchema);
  const [initial] = useState<ProfileValues>(() => ({
    name: draft.saved?.name ?? savedName,
  }));
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileValuesSchema),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const name = useWatch({ control: form.control, name: "name" }) ?? "";
  const dirty = name.trim() !== savedName.trim();
  useUnsaved(dirty);
  const held = useRef(draft);
  useEffect(() => {
    held.current = draft;
  });
  useEffect(() => {
    if (dirty) held.current.keep({ name });
    else held.current.drop();
  }, [dirty, name]);
  return { form, dirty, dropDraft: () => held.current.drop() };
}
// J1's name in React Hook Form (J1 §6): its draft restored and kept while it differs (P35), and the guard held while it does.
