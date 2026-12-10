"use client";

import { useEffect } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { useConfirmLeave } from "@/lib/unsaved";

import { useRecipientListForm } from "../hooks/use-recipient-list-form";
import {
  type ListSend,
  useRecipientListSend,
} from "../hooks/use-recipient-list-send";
import { focusLater } from "../lib/recipient-list-focus";
import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListFormValues } from "../schemas/recipient-list-change-schema";
import { RecipientListForm } from "./recipient-list-form";
import { RecipientListFormBanner } from "./recipient-list-form-banner";
import { RecipientListShell } from "./recipient-list-shell";

export type RecipientListEditorProps = {
  title: string;
  initial: ListFormValues;
  original: string | null;
  words: RecipientListWords;
  showKind: boolean;
  send: ListSend;
  onSent: (listId: string | null) => void;
  onCancel: () => void;
  onClose: () => void;
};

export function RecipientListEditor(props: RecipientListEditorProps) {
  const { words, original } = props;
  const creating = original === null;
  const controls = useRecipientListForm(props.initial, original, words);
  const sender = useRecipientListSend({
    controls,
    words,
    creating,
    send: props.send,
    onSent: props.onSent,
  });
  const confirmLeave = useConfirmLeave();
  useEffect(() => focusLater("[data-list-name]"), []);
  const cancel = async () => {
    if (await confirmLeave("leave")) props.onCancel();
  };
  const ready = creating || controls.counts.any;
  const footer = (
    <div className="flex w-full flex-col gap-4">
      <RecipientListFormBanner
        banner={sender.banner}
        seconds={sender.seconds}
        words={words.banners}
      />
      <div className="flex gap-2 max-tablet:flex-col">
        <ActionButton
          kind="primary"
          allowed={ready && !sender.busy}
          reason={ready ? undefined : words.form.nothingChanged}
          loading={sender.busy}
          onClick={sender.submit}
        >
          {words.form.send}
        </ActionButton>
        <Button
          kind="tertiary"
          disabled={sender.busy}
          onClick={() => void cancel()}
        >
          {words.form.cancel}
        </Button>
      </div>
    </div>
  );
  return (
    <RecipientListShell
      title={props.title}
      closeLabel={words.drawer.close}
      footer={footer}
      busy={sender.busy}
      onClose={props.onClose}
    >
      <RecipientListForm
        controls={controls}
        words={words}
        showKind={props.showKind}
      />
      <VisuallyHidden role="status">
        {sender.busy ? words.form.sending : ""}
      </VisuallyHidden>
    </RecipientListShell>
  );
}
// J11's form in the drawer (J11 §4 item 7, §7): the form, its banner, "Send for approval" waiting for a change, and Cancel with the guard.
