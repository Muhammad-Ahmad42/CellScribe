"use client";

import { createElement } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { AnalysesWords } from "../lib/analyses-words";
import type { RunStatCardsProps } from "./run-stat-cards";
import { RunStatsSkeleton } from "./run-stats-skeleton";

type RunStatCardsChunkProps = Omit<RunStatCardsProps, "words"> & {
  words: RunStatCardsProps["words"] & Pick<AnalysesWords, "run">;
  access: PartErrorWords;
};

const cards = createChunk<RunStatCardsChunkProps>(async () => {
  const { RunStatCards: loaded } = await import("./run-parts");
  return loaded;
});

export function RunStatCards(props: RunStatCardsChunkProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(cards);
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
  if (!view) return <RunStatsSkeleton />;
  return createElement(view, props);
}
// E6's stat cards in E6's chunk (P147): their skeleton meanwhile, their own error with Retry if the code fails.
