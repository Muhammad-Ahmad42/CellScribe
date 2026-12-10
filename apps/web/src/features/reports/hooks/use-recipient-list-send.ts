"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { type FormBanner, formFailure } from "../lib/recipient-list-failure";
import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListFormValues } from "../schemas/recipient-list-change-schema";
import type { ListFormControls } from "./use-recipient-list-form";

export type ListSend = (values: ListFormValues) => Promise<{
  outcome: WriteOutcome<unknown>;
  name: string;
  listId?: string | null;
}>;

type SendOptions = {
  controls: ListFormControls;
  words: RecipientListWords;
  creating: boolean;
  send: ListSend;
  onSent: (listId: string | null) => void;
};

export function useRecipientListSend(options: SendOptions) {
  const { controls, words, creating, send, onSent } = options;
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<FormBanner | null>(null);
  const [seconds, setSeconds] = useState(0);
  const deliver = async (values: ListFormValues) => {
    setBusy(true);
    setBanner(null);
    const { outcome, name, listId } = await send(values);
    setBusy(false);
    if (outcome.ok) {
      const done = creating ? words.toasts.created : words.toasts.sent;
      show({ tone: "status", message: fillTemplate(done, { list: name }) });
      return onSent(listId ?? null);
    }
    const failure = formFailure(outcome.error, words.problems.nameTaken);
    if (failure.field) {
      controls.form.setError(
        failure.field,
        { message: failure.message },
        { shouldFocus: true },
      );
      return;
    }
    setSeconds(outcome.error.retryAfter ?? 0);
    setBanner(failure.banner);
  };
  const submit = () => {
    if (busy) return;
    void controls.form.handleSubmit(deliver)();
  };
  return { busy, banner, seconds, submit };
}

export type ListSendControls = ReturnType<typeof useRecipientListSend>;
// J11's Send for approval (J11 §7, §8): one request at a time, its toast, a refused field under the field, else the form's banner.
