"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { DevicesRevokeDialogProps } from "./devices-revoke-dialog";

const dialog = createChunk<DevicesRevokeDialogProps>(
  async () => (await import("./devices-revoke-dialog")).DevicesRevokeDialog,
);

type DevicesRevokePartProps = Omit<DevicesRevokeDialogProps, "view"> & {
  view: DevicesRevokeDialogProps["view"] | null;
};

export function DevicesRevokePart({ view, ...rest }: DevicesRevokePartProps) {
  const opened = useOpenedPart(dialog, {
    open: view !== null,
    failed: rest.words.openFailed,
    onFailed: rest.onClose,
  });
  if (!view || !opened) return null;
  return createElement(opened, { view, ...rest });
}
// O13 over J16 (B69): its code loads as "Revoke" is pressed; a failed load says so in a toast and nothing is revoked.
