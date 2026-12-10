"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";
import { mergeClasses } from "@/lib/styling/variants";

import { RunNotesSkeleton } from "./run-notes-skeleton";
import type { RunNotesTableProps } from "./run-notes-table";

const FRAME = "flex min-w-0 grow-2 basis-split-main flex-col overflow-hidden";

const table = createChunk<RunNotesTableProps>(async () => {
  const { RunNotesTable: loaded } = await import("./run-notes-table");
  return loaded;
});

export function RunNotesTable(props: RunNotesTableProps) {
  const { words, className } = props;
  const { view, error, retry } = useChunk(table);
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
  if (!view) return <RunNotesSkeleton className={FRAME} />;
  return createElement(view, props);
}
// E6's notes waiting for review in their own chunk (P147): their skeleton while the code arrives, their own error with Retry if it fails.
