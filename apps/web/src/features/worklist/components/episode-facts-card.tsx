import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import { impactLines, whenText } from "../lib/episode-lines";
import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { fillWords } from "../lib/format-figures";
import { EpisodeFact as Fact } from "./episode-fact";

type EpisodeFactsCardProps = {
  episode: EpisodeDetail;
  zone: string;
  words: EpisodeWords;
};

export function EpisodeFactsCard({
  episode,
  zone,
  words,
}: EpisodeFactsCardProps) {
  const { own } = words;
  const when = [whenText(episode, zone, own)];
  if (episode.started_at && !episode.ended_on) {
    when.push(fillWords(own.zoneLine, { zone }));
  }
  const groups = episode.groups.map((group) => group.name);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={own.episodeCard}>
        <CardHead title={own.episodeCard} />
        <dl className="flex flex-col gap-3">
          <Fact term={own.when} lines={when} />
          <Fact
            term={own.where}
            lines={[
              fillWords(own.whereLine, {
                cells: episode.cell_count,
                sites: episode.site_count,
              }),
            ]}
          />
          <Fact
            term={own.kpis}
            lines={episode.kpis.map((kpi) =>
              fillWords(own.kpiLine, { kpi: kpi.name, count: kpi.cell_count }),
            )}
          />
          <Fact term={own.groups} lines={groups.length ? groups : [own.none]} />
          <Fact term={own.impact} lines={impactLines(episode, own)} />
        </dl>
      </section>
    </Card>
  );
}
// D3's Episode card (D3 §4): a list of terms for when, where, its KPIs with their cells, its groups and its impact per KPI.
