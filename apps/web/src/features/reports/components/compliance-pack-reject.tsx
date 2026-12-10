"use client";

import { type ComponentProps, createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { CompliancePackRejectDialog } from "./compliance-pack-reject-dialog";

type DialogProps = ComponentProps<typeof CompliancePackRejectDialog>;

const dialog = createChunk<DialogProps>(
  async () =>
    (await import("./compliance-pack-reject-dialog"))
      .CompliancePackRejectDialog,
);

type CompliancePackRejectProps = Omit<DialogProps, "pack"> & {
  pack: DialogProps["pack"] | null;
};

export function CompliancePackReject({
  pack,
  ...rest
}: CompliancePackRejectProps) {
  const view = useOpenedPart(dialog, {
    open: pack !== null,
    failed: rest.reject.openFailed,
    onFailed: () => rest.onClose(false),
  });
  if (!pack || !view) return null;
  return createElement(view, { key: pack.id, pack, ...rest });
}
// O7 over G3 as an opener mounts it (B69): loaded on the first Reject; a failed load says so in a toast.
