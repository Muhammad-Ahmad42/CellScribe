"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Confidence } from "@/components/ui/confidence";

import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { fillWords } from "../lib/format-figures";
import { EpisodeNoCause } from "./episode-no-cause";

type EpisodeCauseCardProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  words: EpisodeWords;
};

export function EpisodeCauseCard(props: EpisodeCauseCardProps) {
  const { episode, words } = props;
  const { own, shared } = words;
  const { cause } = episode;
  const values = cause && {
    cause: cause.family,
    level: cause.confidence_word,
    percent: cause.confidence_pct,
  };
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={own.causeTitle}>
        <CardHead title={own.causeTitle} />
        {episode.cause_state === "not_enough_data" ? (
          <EpisodeNoCause {...props} />
        ) : cause && values ? (
          <p className="flex flex-col gap-2">
            <span className="sr-only">{fillWords(own.causeName, values)}</span>
            <span aria-hidden="true" className="font-semibold">
              {cause.family}
            </span>
            <span aria-hidden="true" className="text-secondary text-text-muted">
              {cause.name}
            </span>
            <Confidence wide value={cause.confidence_pct} aria-hidden="true">
              {fillWords(own.confidence, values)}
            </Confidence>
          </p>
        ) : (
          <span>{shared.dash}</span>
        )}
      </section>
    </Card>
  );
}
// D3's Likely shared cause (D3 §4, §8): the cause with its wide confidence, or the not-enough-data form.
