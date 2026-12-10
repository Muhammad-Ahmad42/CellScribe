"use client";

import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import {
  type LibraryActionValues,
  libraryActionValuesSchema,
} from "../schemas/library-action-form-schema";

export function useLibraryActionForm(initial: LibraryActionValues) {
  const [defaultValues] = useState(initial);
  const form = useForm<LibraryActionValues>({
    resolver: zodResolver(libraryActionValuesSchema),
    defaultValues,
    reValidateMode: "onSubmit",
    shouldFocusError: false,
  });
  const hints = useFieldArray({ control: form.control, name: "hints" });
  const values = useWatch({ control: form.control });
  const dirty = form.formState.isDirty;
  useUnsaved(dirty);
  return { form, hints, values, dirty };
}

export type LibraryActionFormApi = ReturnType<typeof useLibraryActionForm>;
// J13's form in React Hook Form (J13 §4.2): its values, the hint rows, and the unsaved-changes guard held while it differs.
