"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import { RunIssuesSkeleton } from "./run-issues-skeleton";
import type { RunIssuesTableProps } from "./run-issues-table";

const table = createChunk<RunIssuesTableProps>(async () => {
  const { RunIssuesTable: loaded } = await import("./run-issues-table");
  return loaded;
});

export function RunIssuesTable(props: RunIssuesTableProps) {
  const { words, className } = props;
  const { view, error, retry } = useChunk(table);
  if (error) {
    return (
      <PartError
        className={className}
        title={words.own.error}
        error={error}
        access={words.states}
        onRetry={retry}
      />
    );
  }
  if (!view) return <RunIssuesSkeleton />;
  return createElement(view, props);
}
// E6's issues in their own chunk (P147): their skeleton while the code arrives, their own error with Retry if it fails.
