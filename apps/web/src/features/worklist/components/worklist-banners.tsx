"use client";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import { dayInZone, dayText, fillWords, timeText } from "../lib/format-figures";
import type { WorklistPage } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { Action } from "./banner-action";

type WorklistBannersProps = {
  workspaceId: string;
  page: WorklistPage | null;
  zone: string;
  changed: boolean;
  words: WorklistPageWords;
  onShowLatest: () => void;
};

export function WorklistBanners(props: WorklistBannersProps) {
  const { workspaceId, page, zone, changed, words } = props;
  const { own } = words;
  const partial = page?.partial;
  const stale = page?.stale;
  const health = partial
    ? hrefFor("analyses.dataHealth", { workspaceId, loadId: partial.load_id })
    : "";
  return (
    <>
      {stale ? (
        <StaleBanner lead={own.staleLead}>
          {fillWords(own.staleLine, {
            date: dayInZone(stale.last_file_at, zone),
            time: timeText(stale.last_file_at, zone),
            usual: stale.usual_at ?? "",
            zone,
          })}
          <Action
            href={hrefFor("settings.dataSources", { workspaceId })}
            label={own.openSources}
          />
        </StaleBanner>
      ) : null}
      {partial && page ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">
            {fillWords(own.partialLead, { day: dayText(page.day) })}
          </strong>{" "}
          {fillWords(own.partialLine, {
            missing: (partial.missing ?? []).join(", "),
            loaded: partial.files_loaded,
            expected: partial.files_expected,
          })}
          <Action href={health} label={own.openDataHealth} />
        </Banner>
      ) : null}
      {changed ? (
        <Banner tone="info" compact icon={infoGlyph}>
          {own.changed}{" "}
          <Button kind="tertiary" size="sm" onClick={props.onShowLatest}>
            {own.showLatest}
          </Button>
        </Banner>
      ) : null}
    </>
  );
}
// D2's banners (D2 §8): stale data with "Open data sources", the partial-data strip with "Open data health", and "The worklist changed".
