"use client";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { EpisodeDetail } from "../lib/episode-types";
import type { EpisodeWords } from "../lib/episode-words";
import { dayInZone, dayText, fillWords, timeText } from "../lib/format-figures";
import { EpisodeBannerLink } from "./episode-banner-link";

type EpisodeBannersProps = {
  workspaceId: string;
  episode: EpisodeDetail;
  zone: string;
  words: EpisodeWords;
};

export function EpisodeBanners({
  workspaceId,
  episode,
  zone,
  words,
}: EpisodeBannersProps) {
  const { own, shared } = words;
  const { partial, stale, run } = episode;
  const day = dayText(run.day);
  return (
    <>
      {run.superseded_by ? (
        <Banner tone="warning" icon={infoGlyph}>
          <strong className="font-semibold">{own.supersededLead}</strong>{" "}
          {fillWords(own.supersededLine, { day })}
          <EpisodeBannerLink
            workspaceId={workspaceId}
            capability="analyses.read"
            href={hrefFor("analyses.results", {
              workspaceId,
              runId: run.superseded_by,
            })}
            label={own.openLatest}
            words={shared}
          />
        </Banner>
      ) : null}
      {stale && !episode.ended_on ? (
        <StaleBanner lead={own.staleLead}>
          {fillWords(own.staleLine, {
            date: dayInZone(stale.last_file_at, zone),
            time: timeText(stale.last_file_at, zone),
            usual: stale.usual_at ?? shared.dash,
            zone,
          })}
        </StaleBanner>
      ) : null}
      {partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">
            {fillWords(own.partialLead, { day })}
          </strong>{" "}
          {fillWords(own.partialLine, {
            missing: (partial.missing ?? []).join(", "),
            loaded: partial.files_loaded,
            expected: partial.files_expected,
          })}
          <EpisodeBannerLink
            workspaceId={workspaceId}
            capability="loads.read"
            href={hrefFor("analyses.dataHealth", {
              workspaceId,
              loadId: partial.load_id,
            })}
            label={own.openHealth}
            words={shared}
          />
        </Banner>
      ) : null}
    </>
  );
}
// D3's banners (D3 §8): superseded with the latest results, stale while the episode lasts, and the partial-data strip with data health.
