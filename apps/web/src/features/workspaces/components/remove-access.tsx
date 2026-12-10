"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { RemoveAccessDialogProps } from "./remove-access-dialog";

const dialog = createChunk<RemoveAccessDialogProps>(
  async () => (await import("./remove-access-dialog")).RemoveAccessDialog,
);

type RemoveAccessProps = Omit<RemoveAccessDialogProps, "row"> & {
  row: RemoveAccessDialogProps["row"] | null;
};

export function RemoveAccess({ row, ...rest }: RemoveAccessProps) {
  const view = useOpenedPart(dialog, {
    open: row !== null,
    failed: rest.words.openFailed,
    onFailed: rest.onClose,
  });
  if (!row || !view) return null;
  return createElement(view, { row, ...rest });
}
// O13 over I2 (B69): its code loads as "Remove access" is pressed; a failed load says so in a toast and nothing is removed.
