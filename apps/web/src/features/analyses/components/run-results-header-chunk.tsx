"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import { RunHeaderSkeleton } from "./run-header-skeleton";
import type { RunResultsHeaderProps } from "./run-results-header";

type RunResultsHeaderChunkProps = RunResultsHeaderProps & {
  access: PartErrorWords;
};

const header = createChunk<RunResultsHeaderChunkProps>(async () => {
  const { RunResultsHeader: loaded } = await import("./run-parts");
  return loaded;
});

export function RunResultsHeader(props: RunResultsHeaderChunkProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(header);
  if (error) {
    return (
      <PartError
        title={words.run.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) return <RunHeaderSkeleton />;
  return createElement(view, props);
}
// E6's header in E6's chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails.
