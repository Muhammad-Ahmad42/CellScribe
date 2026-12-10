"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { RecipientListDrawerProps } from "./recipient-list-drawer";

const drawer = createChunk<RecipientListDrawerProps>(
  async () => (await import("./recipient-list-drawer")).RecipientListDrawer,
);

export function RecipientListDrawerSlot(props: RecipientListDrawerProps) {
  const open =
    props.creating || props.listId !== null || props.changeId !== null;
  const view = useOpenedPart(drawer, {
    open,
    failed: props.context.words.toasts.chunkFailed,
    onFailed: props.onClose,
  });
  if (!open || !view) return null;
  return createElement(view, props);
}
// J11's drawer over the page (B69): its code loads on the first open; a failed load says so in a toast and closes.
