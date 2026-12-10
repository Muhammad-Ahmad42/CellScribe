"use client";

import type { ReactNode } from "react";

import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { EpisodeBanners } from "./episode-banners";
import { EpisodeCauseCard } from "./episode-cause-card";
import { EpisodeCellsCard } from "./episode-cells-card";
import { EpisodeFactsCard } from "./episode-facts-card";
import { EpisodeHeader } from "./episode-header";
import { EpisodeTrendCard } from "./episode-trend-card";

type EpisodeBodyProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  zone: string;
  words: EpisodeWords;
  action?: ReactNode;
  announce: (line: string) => void;
};

export function EpisodeBody(props: EpisodeBodyProps) {
  const { workspaceId, episode, zone, words, announce } = props;
  const part = { workspaceId, episode, words };
  return (
    <>
      <EpisodeHeader {...part} zone={zone} action={props.action} />
      <div className="flex flex-col gap-3 empty:hidden">
        <EpisodeBanners {...part} zone={zone} />
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <EpisodeTrendCard {...part} announce={announce} />
          <EpisodeCellsCard {...part} announce={announce} />
        </div>
        <aside
          aria-label={words.own.episodeCard}
          className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide"
        >
          <EpisodeFactsCard episode={episode} zone={zone} words={words} />
          <EpisodeCauseCard {...part} />
        </aside>
      </div>
    </>
  );
}
// D3's body (D3 §4): the header and banners, then the chart and cells beside the episode's facts and shared cause, wrapping as §10 says.
