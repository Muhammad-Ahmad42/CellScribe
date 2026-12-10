"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { SetupChunkFailed } from "./setup-chunk-failed";
import { SetupCompleteSkeleton } from "./setup-complete-skeleton";
import type { SetupCompleteProps } from "./setup-complete-summary";

const summary = createChunk<SetupCompleteProps>(async () => {
  const { SetupCompleteSummary } = await import("./setup-complete-summary");
  return SetupCompleteSummary;
});

export function SetupCompleteChunk(props: SetupCompleteProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(summary);
  if (error) {
    const { title, errorTitle } = words.complete;
    return (
      <SetupChunkFailed
        {...{ title, errorTitle, error, access }}
        onRetry={retry}
      />
    );
  }
  if (!view) return <SetupCompleteSkeleton {...{ workspaceId, words }} />;
  return createElement(view, props);
}
// B7 in its own chunk (P147, B64): its skeleton in the same shape meanwhile, and its own error with Retry if the code fails to come.
