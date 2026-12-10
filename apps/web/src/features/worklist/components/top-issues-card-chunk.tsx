"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";
import { mergeClasses } from "@/lib/styling/variants";

import type { TopIssuesCardProps } from "./top-issues-card";
import { TopIssuesSkeleton } from "./top-issues-skeleton";

const FRAME = "flex min-w-0 grow-2 basis-split-main flex-col overflow-hidden";

const card = createChunk<TopIssuesCardProps>(async () => {
  const { TopIssuesCard: loaded } = await import("./top-issues-card");
  return loaded;
});

export function TopIssuesCard(props: TopIssuesCardProps) {
  const { words, className } = props;
  const { view, error, retry } = useChunk(card);
  if (error) {
    return (
      <PartError
        className={mergeClasses(FRAME, className)}
        title={words.own.error}
        error={error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  if (!view) return <TopIssuesSkeleton className={FRAME} />;
  return createElement(view, props);
}
// D1's Top issues in its own chunk (P147): its skeleton while the code arrives, its own error with Retry if it fails.
