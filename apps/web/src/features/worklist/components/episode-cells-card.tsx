"use client";

import { useEffect, useEffectEvent } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import { useEpisodeCells } from "../hooks/use-episode-cells";
import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { dayText, fillWords } from "../lib/format-figures";
import { EpisodeCellCard } from "./episode-cell-card";
import { EpisodeCellsFooter } from "./episode-cells-footer";
import { EpisodeCellsSkeleton } from "./episode-cells-skeleton";
import { EpisodeCellsTable } from "./episode-cells-table";
import { EpisodeMoreFailed } from "./episode-more-failed";

type EpisodeCellsCardProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  words: EpisodeWords;
  announce: (line: string) => void;
};

export function EpisodeCellsCard(props: EpisodeCellsCardProps) {
  const { workspaceId, episode, words, announce } = props;
  const { own } = words;
  const view = useEpisodeCells(workspaceId, episode.id);
  const tell = useEffectEvent((count: number) =>
    announce(fillWords(own.moreLoaded, { count })),
  );
  useEffect(() => {
    if (view.added > 0) tell(view.added);
  }, [view.added]);
  const { page } = view;
  const withheld =
    page?.withheld_actions.find((item) => item.action === "open_cell") ?? null;
  const shared = { workspaceId, withheld, words };
  return (
    <Card asChild padding="none" className="flex flex-col">
      <section aria-label={own.cellsTitle}>
        <CardHead
          title={own.cellsTitle}
          className="flex-wrap px-card-inline pt-card-block pb-3"
        >
          <span className="text-secondary text-text-muted">
            {fillWords(own.cellsHint, { day: dayText(episode.run.day) })}
          </span>
        </CardHead>
        {view.failed ? (
          <PartError
            className="m-4"
            title={own.cellsError}
            error={view.error}
            access={words.states}
            onRetry={view.retry}
          />
        ) : !page ? (
          <EpisodeCellsSkeleton />
        ) : (
          <>
            <div className="max-tablet:hidden">
              <EpisodeCellsTable
                {...shared}
                caption={fillWords(own.cellsCaption, { title: episode.name })}
                cells={page.data}
              />
            </div>
            <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
              {page.data.map((cell) => (
                <EpisodeCellCard key={cell.issue_id} {...shared} cell={cell} />
              ))}
            </ul>
            {view.moreError ? (
              <EpisodeMoreFailed
                error={view.moreError}
                words={words}
                onRetry={view.retry}
              />
            ) : null}
            <EpisodeCellsFooter view={view} words={words} />
          </>
        )}
      </section>
    </Card>
  );
}
// D3's Cells affected (D3 §4, §7): ranked by impact, a table or cards on phones, "Show more" by cursor, each failure in its own place.
