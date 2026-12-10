"use client";

import { type FieldErrors, useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@/lib/forms";

import { rejectBody } from "../lib/cause-feedback-body";
import { focusCauseField } from "../lib/focus-cause-field";
import type { AppError } from "@/lib/errors";
import {
  type CauseFormValues,
  causeFormSchema,
  EMPTY_CAUSE_FORM,
} from "../schemas/cause-feedback-schema";
import type { CauseLabelRequest } from "../lib/worklist-types";

type Send = (body: CauseLabelRequest, done: string) => Promise<AppError | null>;

export function useCauseForm(code: string | null, send: Send, done: string) {
  const fields = useForm<CauseFormValues>({
    resolver: zodResolver(causeFormSchema),
    defaultValues: EMPTY_CAUSE_FORM,
    reValidateMode: "onChange",
    shouldFocusError: false,
  });
  const note = useWatch({ control: fields.control, name: "note" });
  const invalid = (errors: FieldErrors<CauseFormValues>) =>
    focusCauseField(errors.choice ? "choice" : errors.other ? "other" : "note");
  const submit = fields.handleSubmit((values) => {
    if (!code) return;
    void send(rejectBody(code, values), done).then((error) => {
      if (!error?.fields.note) return;
      fields.setError("note", { message: "note" });
      focusCauseField("note");
    });
  }, invalid);
  return { fields, typed: note.length > 0, reject: () => void submit() };
}
// O8's reject form state (O8 §7, §8): its fields checked on press, the first refused one focused, a note the API refused marked.
