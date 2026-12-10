"use client";

import { useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { zodResolver } from "@/lib/forms";
import { useToast } from "@/lib/toasts";
import { useUnsaved } from "@/lib/unsaved";

import { correctionOf, valuesOf } from "../lib/sites-correction";
import type { SitesWords } from "../lib/sites-words";
import {
  type SitesCorrectionValues,
  sitesCorrectionSchema,
} from "../schemas/sites-correction-schema";
import type { CellRow } from "../schemas/sites-schema";
import { correctCell, type SitesListStore } from "../store/sites-store";
import { useFailureToast } from "./use-sites-import";

type EditorContext = {
  workspaceId: string;
  store: SitesListStore;
  row: CellRow;
  words: SitesWords;
  onSaved: () => void;
};

type Form = UseFormReturn<SitesCorrectionValues>;

const FIELD_OF: Readonly<Record<string, keyof SitesCorrectionValues>> = {
  eci: "identity",
  nci: "identity",
};

function placeFieldErrors(form: Form, error: AppError, words: SitesWords) {
  for (const [pointer, messages] of Object.entries(error.fields)) {
    const key = pointer.replace(/^\//, "");
    const field = FIELD_OF[key] ?? (key as keyof SitesCorrectionValues);
    if (field in form.getValues()) {
      form.setError(field, { message: messages[0] ?? words.rules.whole });
    }
  }
}

export function useSitesEditor(context: EditorContext) {
  const { workspaceId, store, row, words, onSaved } = context;
  const form = useForm<SitesCorrectionValues>({
    resolver: zodResolver(sitesCorrectionSchema),
    defaultValues: valuesOf(row),
    reValidateMode: "onSubmit",
  });
  useUnsaved(form.formState.isDirty);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const { show } = useToast();
  const fail = useFailureToast(words);
  const save = async (values: SitesCorrectionValues) => {
    const change = correctionOf(row, values);
    if (Object.keys(change).length === 0) return onSaved();
    setBusy(true);
    setConflict(false);
    const outcome = await correctCell(store, workspaceId, row, change);
    setBusy(false);
    if (outcome.ok) {
      form.reset(values);
      show({
        tone: "status",
        message: fillTemplate(words.toasts.saved, { name: row.name }),
      });
      return onSaved();
    }
    const { error } = outcome;
    if (error.kind === "conflict") return setConflict(true);
    if (error.kind === "validation")
      return placeFieldErrors(form, error, words);
    fail(error, words.toasts.saveFailed, () => void form.handleSubmit(save)());
  };
  return { form, busy, conflict, submit: form.handleSubmit(save) };
}

export type SitesEditorApi = ReturnType<typeof useSitesEditor>;
// J9's row editor (J9 §7): the row's values in React Hook Form under the unsaved guard, the changed fields patched, 412, 422 and toasts.
