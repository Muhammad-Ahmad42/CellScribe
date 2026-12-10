"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { RunFailure } from "./run-failure";
import type { RunsPageProps } from "./runs-page";
import { RunsPageSkeleton } from "./runs-page-skeleton";

const page = createChunk<RunsPageProps>(async () => {
  const { RunsPage: loaded } = await import("./runs-page");
  return loaded;
});

export function RunsPage(props: RunsPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return <RunFailure {...failure} {...{ error, access }} onRetry={retry} />;
  }
  if (!view) return <RunsPageSkeleton />;
  return createElement(view, props);
}
// E1 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
