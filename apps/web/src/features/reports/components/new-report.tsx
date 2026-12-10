"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type { NewReportProps } from "../hooks/use-new-report";

export type { NewReportProps };

const drawer = createChunk<NewReportProps>(
  async () => (await import("./new-report-drawer")).NewReportDrawer,
);

export function NewReport(props: NewReportProps) {
  const view = useOpenedPart(drawer, {
    open: props.open,
    failed: props.words.head.chunkFailed,
    onFailed: props.onClose,
  });
  if (!props.open || !view) return null;
  return createElement(view, props);
}
// O10 over its opener (O10 §3, B69): its code loads on the first open; a failed load says so in a toast and closes.
