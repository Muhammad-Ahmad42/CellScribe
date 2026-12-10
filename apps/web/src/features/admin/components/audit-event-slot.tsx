"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { AuditEventDrawerProps } from "./audit-event-drawer";

const drawer = createChunk<AuditEventDrawerProps>(async () => {
  const { AuditEventDrawer: loaded } = await import("./audit-event-drawer");
  return loaded;
});

export function AuditEventSlot(props: AuditEventDrawerProps) {
  const view = useOpenedPart(drawer, {
    open: props.seq !== null,
    failed: props.words.drawer.errorTitle,
    onFailed: props.onClose,
  });
  return view ? createElement(view, props) : null;
}
// J14's event drawer as it opens (B69): its code loads with the first open; a failed load says so in a toast and clears ?event=.
