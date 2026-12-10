"use client";

import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { useUnsaved } from "@/lib/unsaved";

import { listResolver } from "../lib/recipient-list-checks";
import { focusLater } from "../lib/recipient-list-focus";
import type { RecipientListWords } from "../lib/recipient-list-words";
import {
  changeCounts,
  emptyRow,
  type ListFormValues,
} from "../schemas/recipient-list-change-schema";

export function useRecipientListForm(
  initial: ListFormValues,
  original: string | null,
  words: RecipientListWords,
) {
  const [baseline] = useState(() => JSON.stringify(initial));
  const form = useForm<ListFormValues>({
    resolver: listResolver(words.problems),
    defaultValues: initial,
    reValidateMode: "onSubmit",
    shouldFocusError: true,
  });
  const added = useFieldArray({ control: form.control, name: "added" });
  const watched = useWatch({ control: form.control });
  const values = { ...initial, ...watched } as ListFormValues;
  useUnsaved(JSON.stringify(values) !== baseline);
  const counts = changeCounts(values, original);
  const addRow = () => {
    added.append(emptyRow(), { shouldFocus: false });
    focusLater(`[data-new-row="${added.fields.length}"] input`);
  };
  const toggle = (index: number) => {
    const path = `existing.${index}.remove` as const;
    form.setValue(path, !form.getValues(path), { shouldDirty: true });
    form.clearErrors("root");
  };
  return { form, values, counts, added, addRow, toggle };
}

export type ListFormControls = ReturnType<typeof useRecipientListForm>;
// J11's form in React Hook Form (J11 §4 item 7): its rows, the guard held while it differs, add, remove and keep, and the counts.
