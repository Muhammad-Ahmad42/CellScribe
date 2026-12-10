"use client";

import { useState } from "react";

import { acceptBody } from "../lib/cause-feedback-body";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { useCauseForm } from "./use-cause-form";
import { useCauseSave } from "./use-cause-save";
import { useIssue } from "./use-issue";

export type CauseForm = "check" | "reject";

export type CauseFeedbackOptions = {
  workspaceId: string;
  issueId: string;
  causeCode: string | null;
  form: CauseForm;
  words: CauseFeedbackWords;
  onClose: () => void;
};

export function useCauseFeedback(options: CauseFeedbackOptions) {
  const { workspaceId, issueId, causeCode, words, onClose } = options;
  const read = useIssue(workspaceId, issueId);
  const [form, setForm] = useState<CauseForm>(options.form);
  const issue = read.resource.data;
  const cause =
    issue?.causes.find((each) => each.code === causeCode) ??
    issue?.causes[0] ??
    null;
  const save = useCauseSave({
    label: read.label,
    cell: issue?.cell.name ?? "",
    onSaved: onClose,
  });
  const rejecting = useCauseForm(
    cause?.code ?? null,
    save.send,
    words.toasts.saved,
  );
  const accept = () => {
    if (cause) void save.send(acceptBody(cause.code), words.toasts.accepted);
  };
  return {
    read,
    issue,
    cause,
    form,
    showReject: () => setForm("reject"),
    fields: rejecting.fields,
    typed: rejecting.typed,
    save,
    accept,
    reject: rejecting.reject,
  };
}
// O8's state (O8 §7): the issue's read, which form shows, the reject form's fields, and the two ways to save, accept and reject.
