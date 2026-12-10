"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { SetupChecklistProps } from "./setup-checklist";
import { SetupChecklistSkeleton } from "./setup-checklist-skeleton";
import { SetupChunkFailed } from "./setup-chunk-failed";

const checklist = createChunk<SetupChecklistProps>(async () => {
  const { SetupChecklist } = await import("./setup-checklist");
  return SetupChecklist;
});

export function SetupChecklistChunk(props: SetupChecklistProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(checklist);
  if (error) {
    const { title, errorTitle } = words.checklist;
    return (
      <SetupChunkFailed
        {...{ title, errorTitle, error, access }}
        onRetry={retry}
      />
    );
  }
  if (!view) return <SetupChecklistSkeleton words={words} />;
  return createElement(view, props);
}
// B5 in its own chunk (P147, B64): its skeleton in the same shape meanwhile, and its own error with Retry if the code fails to come.
