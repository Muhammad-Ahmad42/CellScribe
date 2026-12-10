"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { IssueAnalysisProps } from "./issue-analysis";
import { IssueSkeleton } from "./issue-skeleton";

const screen = createChunk<IssueAnalysisProps>(async () => {
  const { IssueAnalysis: loaded } = await import("./issue-analysis");
  return loaded;
});

export function IssueAnalysis(props: IssueAnalysisProps) {
  const { page, words } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.own.error}
          error={error}
          access={words.states}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <IssueSkeleton />;
  return createElement(view, props);
}
// D4's screen in its own chunk (P147): its skeleton meanwhile, the page's own error with Retry if the code fails.
