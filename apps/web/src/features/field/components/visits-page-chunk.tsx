"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { VisitsPageProps } from "./visits-page";
import { VisitsFailure } from "./visits-failure";
import { VisitsPageSkeleton } from "./visits-page-skeleton";

const page = createChunk<VisitsPageProps>(async () => {
  const { VisitsPage: loaded } = await import("./visits-page");
  return loaded;
});

export function VisitsPage(props: VisitsPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <VisitsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <VisitsPageSkeleton label={words.loading} />;
  return createElement(view, props);
}
// K13 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
