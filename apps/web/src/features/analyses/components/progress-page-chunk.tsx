"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { ProgressPageProps } from "./progress-page";
import { ProgressSkeleton } from "./progress-skeleton";
import { RunFailure } from "./run-failure";

const page = createChunk<ProgressPageProps>(async () => {
  const { ProgressPage: loaded } = await import("./progress-page");
  return loaded;
});

export function ProgressPage(props: ProgressPageProps) {
  const { workspaceId, page: name, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: name, error, access };
    return <RunFailure {...failure} title={words.error} onRetry={retry} />;
  }
  if (!view) return <ProgressSkeleton />;
  return createElement(view, props);
}
// E5 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
