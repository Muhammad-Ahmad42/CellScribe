"use client";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { dayInZone, dayText, fillWords, timeText } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Issue } from "../lib/worklist-types";
import { Action } from "./banner-action";

type IssueBannersProps = {
  workspaceId: string;
  issue: Issue;
  zone: string;
  words: IssueWords;
};

export function IssueBanners({
  workspaceId,
  issue,
  zone,
  words,
}: IssueBannersProps) {
  const { own } = words;
  const loads = useCan("loads.read");
  const sources = useCan("sources.read");
  const { partial, stale, run } = issue;
  return (
    <>
      {partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">{own.partialLead}</strong>{" "}
          {fillWords(own.partialLine, {
            loaded: partial.files_loaded,
            expected: partial.files_expected,
            day: dayText(issue.day),
          })}
          {loads ? (
            <Action
              href={hrefFor("analyses.dataHealth", {
                workspaceId,
                loadId: partial.load_id,
              })}
              label={own.openHealth}
            />
          ) : null}
        </Banner>
      ) : null}
      {stale ? (
        <StaleBanner lead={own.staleLead}>
          {fillWords(own.staleLine, {
            date: dayInZone(stale.last_file_at, zone),
            time: timeText(stale.last_file_at, zone),
          })}
          {sources ? (
            <Action
              href={hrefFor("settings.dataSources", { workspaceId })}
              label={own.checkSources}
            />
          ) : null}
        </StaleBanner>
      ) : null}
      {run.state === "superseded" ? (
        <Banner tone="info" icon={infoGlyph}>
          <strong className="font-semibold">{own.supersededLead}</strong>{" "}
          {own.supersededLine}
          {run.superseded_by ? (
            <Action
              href={hrefFor("analyses.results", {
                workspaceId,
                runId: run.superseded_by,
              })}
              label={own.openNewer}
            />
          ) : null}
        </Banner>
      ) : null}
    </>
  );
}
// D4's banners under the header (D4 §8): partial data, stale data and a superseded run, each with the page that explains it.
