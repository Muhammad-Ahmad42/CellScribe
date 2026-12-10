"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { DevicesCodeDialogProps } from "./devices-code-dialog";

const dialog = createChunk<DevicesCodeDialogProps>(
  async () => (await import("./devices-code-dialog")).DevicesCodeDialog,
);

type DevicesCodePartProps = Omit<
  DevicesCodeDialogProps,
  "code" | "owner" | "expiresAt"
> & {
  issued: { code: string | null; owner: string; expiresAt: string } | null;
};

export function DevicesCodePart({ issued, ...rest }: DevicesCodePartProps) {
  const view = useOpenedPart(dialog, {
    open: issued !== null,
    failed: rest.words.openFailed,
    onFailed: rest.onClose,
  });
  if (!issued?.code || !view) return null;
  const { code, owner, expiresAt } = issued;
  return createElement(view, { code, owner, expiresAt, ...rest });
}
// O-part over J16 (B69): the code dialog's code loads as the code arrives; a failed load says so in a toast and clears the code.
