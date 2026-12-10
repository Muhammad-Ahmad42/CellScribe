"use client";

import { type ComponentProps, createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { ExportDialog } from "./export-dialog";

type DialogProps = ComponentProps<typeof ExportDialog>;

const dialog = createChunk<DialogProps>(
  async () => (await import("./export-dialog")).ExportDialog,
);

export type ReportExportProps = Omit<DialogProps, "initial"> & {
  open: boolean;
  initial?: DialogProps["initial"];
};

const DEFAULT = { format: "pdf", theme: "light" } as const;

export function ReportExport({
  open,
  initial = DEFAULT,
  ...rest
}: ReportExportProps) {
  const view = useOpenedPart(dialog, {
    open,
    failed: rest.words.export.openFailed,
    onFailed: rest.onClose,
  });
  if (!open || !view) return null;
  return createElement(view, { initial, ...rest });
}
// O9 over its opener (O9 §3, B69): its code loads on the first open, PDF and Light chosen; a failed load says so in a toast and closes.
