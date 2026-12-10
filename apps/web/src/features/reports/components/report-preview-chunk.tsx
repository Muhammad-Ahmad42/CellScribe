"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { ReportPreviewFailure } from "./report-preview-failure";
import type { ReportPreviewProps } from "./report-preview";
import { ReportPreviewSkeleton } from "./report-preview-skeleton";

const page = createChunk<ReportPreviewProps>(async () => {
  const { ReportPreview: loaded } = await import("./report-preview");
  return loaded;
});

export function ReportPreview(props: ReportPreviewProps) {
  const { workspaceId, page: name, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: name, error, access, onRetry: retry };
    return <ReportPreviewFailure {...failure} title={words.preview.error} />;
  }
  if (!view) return <ReportPreviewSkeleton />;
  return createElement(view, props);
}
// G2's page in its own chunk (P147): its skeleton meanwhile, the page's own error with Retry if the code fails.
