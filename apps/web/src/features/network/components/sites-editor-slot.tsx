"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { SitesEditorDrawerProps } from "./sites-editor-drawer";

const drawer = createChunk<SitesEditorDrawerProps>(async () => {
  const { SitesEditorDrawer: loaded } = await import("./sites-editor-drawer");
  return loaded;
});

type SitesEditorSlotProps = Omit<SitesEditorDrawerProps, "row"> & {
  row: SitesEditorDrawerProps["row"] | null;
};

export function SitesEditorSlot({ row, ...rest }: SitesEditorSlotProps) {
  const view = useOpenedPart(drawer, {
    open: row !== null,
    failed: rest.words.toasts.editorFailed,
    onFailed: rest.onClose,
  });
  if (!view || !row) return null;
  return createElement(view, { ...rest, row, key: row.id });
}
// J9's editor as it opens (B69): its code loads with the first "Correct"; a failed load says so in a toast and clears ?cell=.
