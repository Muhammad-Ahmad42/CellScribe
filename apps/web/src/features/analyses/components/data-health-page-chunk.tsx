"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { DataHealthPageProps } from "./data-health-page";
import { DataHealthSkeleton } from "./data-health-skeleton";
import { RunFailure } from "./run-failure";

const page = createChunk<DataHealthPageProps>(async () => {
  const { DataHealthPage: loaded } = await import("./data-health-page");
  return loaded;
});

export function DataHealthPage(props: DataHealthPageProps) {
  const { workspaceId, page: name, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: name, error, access };
    return <RunFailure {...failure} title={words.error} onRetry={retry} />;
  }
  if (!view) return <DataHealthSkeleton />;
  return createElement(view, props);
}
// E4 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
