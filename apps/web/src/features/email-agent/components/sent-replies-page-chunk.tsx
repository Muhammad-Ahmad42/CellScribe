"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { EmailsFailure } from "./emails-failure";
import type { SentRepliesPageProps } from "./sent-replies-page";
import { SentRepliesPageSkeleton } from "./sent-replies-page-skeleton";

const page = createChunk<SentRepliesPageProps>(async () => {
  const { SentRepliesPage: loaded } = await import("./sent-replies-page");
  return loaded;
});

export function SentRepliesPage(props: SentRepliesPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <SentRepliesPageSkeleton />;
  return createElement(view, props);
}
// F6 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
