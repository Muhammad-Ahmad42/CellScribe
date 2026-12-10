"use client";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatInstantDayWithYear,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HeatmapPage } from "../schemas/network-health-schema";
import { HealthLink } from "./health-link";

type Marks = Pick<HeatmapPage, "stale" | "partial">;

type NetworkHealthBannersProps = {
  workspaceId: string;
  marks: Marks | null;
  day: string | null;
  zone: string;
  words: NetworkHealthWords;
};

const LINK = "-my-1 ms-1 text-text underline";

export function NetworkHealthBanners(props: NetworkHealthBannersProps) {
  const { workspaceId, marks, day, zone, words } = props;
  const { stale, partial } = marks ?? {};
  if (!stale && !partial) return null;
  const { banners } = words;
  return (
    <div className="flex flex-col gap-3">
      {stale ? (
        <StaleBanner lead={banners.stale.lead}>
          {fillTemplate(banners.stale.body, {
            date: formatInstantDayWithYear(stale.last_file_at, zone),
            time: formatClock(stale.last_file_at, zone),
            usual: stale.usual_at ?? words.dash,
            zone,
          })}
          <HealthLink
            className={LINK}
            href={hrefFor("settings.dataSources", { workspaceId })}
            label={banners.stale.action}
            capability="sources.read"
            reason={banners.needs}
          />
        </StaleBanner>
      ) : null}
      {partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">
            {fillTemplate(banners.partial.lead, {
              day: day ? formatDayWithYear(day) : words.dash,
            })}
          </strong>{" "}
          {fillTemplate(banners.partial.body, {
            missing: (partial.missing ?? []).join(", "),
            loaded: partial.files_loaded,
            expected: partial.files_expected,
          })}
          <HealthLink
            className={LINK}
            href={hrefFor("analyses.dataHealth", {
              workspaceId,
              loadId: partial.load_id,
            })}
            label={banners.partial.action}
            capability="loads.read"
            reason={banners.needs}
          />
        </Banner>
      ) : null}
    </div>
  );
}
// D6's banners (D6 §8), 12 apart: stale data with "Open data sources", and the partial-data strip with "Open data health".
