"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { ReportsPageProps } from "./reports-page";
import { ReportsFailure } from "./reports-failure";
import { ReportsPageSkeleton } from "./reports-page-skeleton";

const page = createChunk<ReportsPageProps>(async () => {
  const { ReportsPage: loaded } = await import("./reports-page");
  return loaded;
});

export function ReportsPage(props: ReportsPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <ReportsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <ReportsPageSkeleton />;
  return createElement(view, props);
}
// G1 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
