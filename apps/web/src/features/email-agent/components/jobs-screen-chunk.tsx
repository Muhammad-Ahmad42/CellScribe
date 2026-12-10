"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { JobsScreenProps } from "./jobs-screen";
import { JobsFailure } from "./jobs-failure";
import { JobsSkeleton } from "./jobs-skeleton";

const page = createChunk<JobsScreenProps>(async () => {
  const { JobsScreen: loaded } = await import("./jobs-screen");
  return loaded;
});

export function JobsScreen(props: JobsScreenProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return <JobsFailure {...failure} {...{ error, access }} onRetry={retry} />;
  }
  if (!view) return <JobsSkeleton />;
  return createElement(view, props);
}
// F4 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
