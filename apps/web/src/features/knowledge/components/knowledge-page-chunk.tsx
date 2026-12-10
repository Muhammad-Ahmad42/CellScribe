"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { KnowledgePageProps } from "./knowledge-page";
import { KnowledgeFailure } from "./knowledge-failure";
import { KnowledgePageSkeleton } from "./knowledge-page-skeleton";

const page = createChunk<KnowledgePageProps>(async () => {
  const { KnowledgePage: loaded } = await import("./knowledge-page");
  return loaded;
});

export function KnowledgePage(props: KnowledgePageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <KnowledgeFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <KnowledgePageSkeleton />;
  return createElement(view, props);
}
// D12 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
