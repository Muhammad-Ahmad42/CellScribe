"use client";

import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { hrefFor } from "@/lib/navigation";

import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { GatedLink } from "./gated-link";

type EpisodeNoCauseProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  words: EpisodeWords;
};

export function EpisodeNoCause({
  workspaceId,
  episode,
  words,
}: EpisodeNoCauseProps) {
  const { own, shared } = words;
  return (
    <>
      <Pill tone="outline" icon={statusUnknownGlyph} className="self-start">
        {own.noCause}
      </Pill>
      <p className="text-meta text-text-muted">{own.noCauseLine}</p>
      {episode.load_id ? (
        <GatedLink
          workspaceId={workspaceId}
          capability="loads.read"
          href={hrefFor("analyses.dataHealth", {
            workspaceId,
            loadId: episode.load_id,
          })}
          words={shared}
          kind="tertiary"
          size="sm"
          className="-ms-3 self-start"
        >
          {own.seeMissing}
        </GatedLink>
      ) : null}
    </>
  );
}
// D3's not-enough-data form (05 §11): the outline pill, why CellScribe does not guess, and "See what is missing" for the run's load.
