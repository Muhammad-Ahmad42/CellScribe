"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Section } from "@/components/layout/section";
import { createChunk, useChunk } from "@/lib/chunks";

import type { EpisodesSectionProps } from "./episodes-section";
import { EpisodesSkeleton } from "./episodes-skeleton";

const section = createChunk<EpisodesSectionProps>(async () => {
  const { EpisodesSection: loaded } = await import("./episodes-section");
  return loaded;
});

export function EpisodesSection(props: EpisodesSectionProps) {
  const { words, className } = props;
  const { view, error, retry } = useChunk(section);
  if (error) {
    return (
      <Section title={words.own.heading} className={className}>
        <PartError
          title={words.own.error}
          error={error}
          access={words.states}
          onRetry={retry}
        />
      </Section>
    );
  }
  if (!view) return <EpisodesSkeleton />;
  return createElement(view, props);
}
// E6's Episodes in their own chunk (P147): their skeleton while the code arrives, their own error with Retry if it fails.
