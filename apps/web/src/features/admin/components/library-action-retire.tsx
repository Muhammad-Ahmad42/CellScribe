"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import { retireId } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";
import type { LibraryAction } from "../schemas/library-action-schema";
import type { LibraryActionRetireDialogProps } from "./library-action-retire-dialog";

const dialog = createChunk<LibraryActionRetireDialogProps>(
  async () =>
    (await import("./library-action-retire-dialog")).LibraryActionRetireDialog,
);

export type Retiring = { action: LibraryAction; then: string };

type LibraryActionRetireProps = {
  retiring: Retiring | null;
  words: ActionLibraryWords["retire"];
  onConfirm: (retiring: Retiring) => void;
  onClose: () => void;
};

const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

export function LibraryActionRetire(props: LibraryActionRetireProps) {
  const { retiring, words, onConfirm, onClose } = props;
  const view = useOpenedPart(dialog, {
    open: retiring !== null,
    failed: words.openFailed,
    onFailed: onClose,
  });
  if (!retiring || !view) return null;
  return createElement(view, {
    title: retiring.action.title,
    words,
    onConfirm: () => {
      onClose();
      onConfirm(retiring);
    },
    onClose: () => {
      onClose();
      focusLater(retireId(retiring.action.id));
    },
  });
}
// J13's O13 opener (J13 §7, §9): the dialog loads as it opens; Cancel and Escape return focus to Retire, confirming sends the retire.
