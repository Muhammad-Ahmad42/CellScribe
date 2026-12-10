"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { ComplaintsPageSkeleton } from "./complaints-page-skeleton";
import type { ComplaintsPageProps } from "./complaints-page";
import { EmailsFailure } from "./emails-failure";

const page = createChunk<ComplaintsPageProps>(async () => {
  const { ComplaintsPage: loaded } = await import("./complaints-page");
  return loaded;
});

export function ComplaintsPage(props: ComplaintsPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <ComplaintsPageSkeleton />;
  return createElement(view, props);
}
// F8 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
