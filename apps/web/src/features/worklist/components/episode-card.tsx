import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { CardHead } from "@/components/ui/card-head";
import { Confidence } from "@/components/ui/confidence";
import { chevronRightGlyph } from "@/components/ui/icons";
import { SEVERITY_EDGE, SeverityPill } from "@/components/ui/severity-pill";
import { hrefFor } from "@/lib/navigation";

import { whenText } from "../lib/episode-text";
import { countText, fillWords } from "../lib/format-figures";
import type { Episode } from "../lib/worklist-types";
import type { EpisodesWords } from "../lib/worklist-words";
import { EpisodeSpark } from "./episode-spark";

type EpisodeCardProps = {
  workspaceId: string;
  episode: Episode;
  runDay: string | null;
  zone: string;
  linked: boolean;
  words: EpisodesWords;
};

export function EpisodeCard({
  workspaceId,
  episode,
  runDay,
  zone,
  linked,
  words,
}: EpisodeCardProps) {
  const { own, shared } = words;
  const cause = episode.cause;
  return (
    <Card
      asChild
      padding="screen"
      edge={SEVERITY_EDGE[episode.severity]}
      className="flex flex-col gap-3"
    >
      <article>
        <CardHead title={episode.name} level={3}>
          <SeverityPill severity={episode.severity} words={shared.severity} />
        </CardHead>
        <div className="flex flex-wrap items-center gap-4">
          <EpisodeSpark episode={episode} runDay={runDay} words={words} />
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-1 text-secondary">
            <dt className="text-text-muted">{own.when}</dt>
            <dd className="m-0 tabular-nums">
              {whenText(episode, zone, words)}
            </dd>
            <dt className="text-text-muted">{own.where}</dt>
            <dd className="m-0 tabular-nums">
              {fillWords(own.whereLine, {
                cells: countText(episode.cell_count),
                sites: countText(episode.site_count),
              })}
            </dd>
            <dt className="text-text-muted">{own.kpis}</dt>
            <dd className="m-0">{episode.kpi_short_names.join(", ")}</dd>
          </dl>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          {cause ? (
            <span className="inline-flex items-center gap-2 text-secondary">
              <span>
                {own.sharedCause}{" "}
                <span className="font-medium">{cause.family}</span>
              </span>
              <Confidence value={cause.confidence_pct}>
                <span className="text-text-muted tabular-nums">
                  {fillWords(shared.confidence, {
                    word: cause.confidence_word,
                    pct: cause.confidence_pct,
                  })}
                </span>
              </Confidence>
            </span>
          ) : null}
          {linked ? (
            <Button asChild kind="tertiary" size="sm">
              <Link
                href={hrefFor("worklist.episode", {
                  workspaceId,
                  episodeId: episode.id,
                })}
              >
                {own.openEpisode}
                <Icon glyph={chevronRightGlyph} />
              </Link>
            </Button>
          ) : null}
        </div>
      </article>
    </Card>
  );
}
// One network-wide episode (E6 §4): name and severity, its sparkline with a hidden table, when, where and KPIs, and the shared cause.
