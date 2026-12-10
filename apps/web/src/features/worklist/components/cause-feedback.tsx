"use client";

import { type ComponentProps, createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import { useReturnFocus } from "../hooks/use-return-focus";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import type { PartWords } from "../lib/worklist-words";
import type {
  CauseFeedbackDialog,
  CauseFeedbackRequest,
} from "./cause-feedback-dialog";

const dialog = createChunk<ComponentProps<typeof CauseFeedbackDialog>>(
  async () => (await import("./cause-feedback-dialog")).CauseFeedbackDialog,
);

type Held = { request: CauseFeedbackRequest | null; key: number };

export type CauseFeedbackProps = {
  workspaceId: string;
  request: CauseFeedbackRequest | null;
  words: PartWords<CauseFeedbackWords>;
  onClose: () => void;
};

export function CauseFeedback(props: CauseFeedbackProps) {
  const { workspaceId, request, words, onClose } = props;
  const [held, setHeld] = useState({ request: null, key: 0 } as Held);
  if (request && request !== held.request) {
    setHeld({ request, key: held.key + 1 });
  }
  const view = useOpenedPart(dialog, {
    open: request !== null,
    failed: words.own.openFailed,
    onFailed: onClose,
  });
  const onCloseFocus = useReturnFocus(request !== null);
  if (!view || !held.request) return null;
  return createElement(view, {
    key: held.key,
    workspaceId,
    request: held.request,
    open: request !== null,
    words,
    onClose,
    onCloseFocus,
  });
}
// O8's slot (O8 §1): an opener hands it a request; it opens the check or reject form from its own chunk.
