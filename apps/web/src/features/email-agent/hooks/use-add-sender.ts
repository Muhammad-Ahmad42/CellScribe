"use client";

import type { FormEvent } from "react";
import { useForm } from "react-hook-form";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { zodResolver } from "@/lib/forms";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";
import { useUnsaved } from "@/lib/unsaved";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { senderToastOf } from "../lib/sender-failure";
import {
  senderCreateOf,
  senderFormSchema,
  type SenderValues,
} from "../schemas/sender-entry-schema";
import { addSender, type SenderStore } from "../store/sender-allowlist-store";

type AddSenderOptions = {
  store: SenderStore;
  workspaceId: string;
  words: AgentSettingsWords;
};

const EMPTY: SenderValues = { pattern: "", note: "" };

export function useAddSender({ store, workspaceId, words }: AddSenderOptions) {
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const form = useForm<SenderValues>({
    resolver: zodResolver(senderFormSchema),
    defaultValues: EMPTY,
    reValidateMode: "onSubmit",
  });
  useUnsaved(form.formState.isDirty);
  const fail = (error: AppError) => {
    if (error.status === 409) {
      form.setError("pattern", { message: "alreadyAllowed" });
      return form.setFocus("pattern");
    }
    const toast = senderToastOf(error, words.form);
    show({ tone: "alert", message: toast.message, retryAfter: toast.seconds });
    if (toast.denied) void refresh();
  };
  const run = async (values: SenderValues) => {
    const body = senderCreateOf(values);
    const outcome = await addSender(store, workspaceId, body);
    if (!outcome.ok) return fail(outcome.error);
    form.reset(EMPTY);
    const { addedToast } = words.senders;
    const message = fillTemplate(addedToast, { pattern: body.pattern });
    show({ tone: "status", message });
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(run)(event);
  return { form, submit, busy: form.formState.isSubmitting };
}
// J10's add row (J10 §7): an address or domain and its note, written at once; the 409 under the field, input kept on a failure.
