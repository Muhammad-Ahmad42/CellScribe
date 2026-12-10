"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { RunFailure } from "./run-failure";
import { RunHeaderSkeleton } from "./run-header-skeleton";
import type { RunPageProps } from "./run-page-body";

const page = createChunk<RunPageProps>(async () => {
  const { RunPage: loaded } = await import("./run-parts");
  return loaded;
});

export function RunPage(props: RunPageProps) {
  const { workspaceId, page: name, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: name, error, access, onRetry: retry };
    return <RunFailure {...failure} title={words.run.error} />;
  }
  if (!view) return <RunHeaderSkeleton />;
  return createElement(view, props);
}
// E6's page around its parts in E6's chunk (P147): its header's skeleton meanwhile, the page's own error with Retry if the code fails.
