"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { EpisodePageProps } from "./episode-page";
import { EpisodeSkeleton } from "./episode-skeleton";

const screen = createChunk<EpisodePageProps>(async () => {
  const { EpisodePage: loaded } = await import("./episode-page");
  return loaded;
});

export function EpisodePage(props: EpisodePageProps) {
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
  if (!view) return <EpisodeSkeleton />;
  return createElement(view, props);
}
// D3's screen in its own chunk (P147): its skeleton meanwhile, the page's own error with Retry if the code fails.
