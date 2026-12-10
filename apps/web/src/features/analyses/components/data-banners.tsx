"use client";

import Link from "next/link";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  formatShortDay,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { AnalysesWords } from "../lib/analyses-words";
import type { LoadSummary } from "../schemas/load-schema";
import { BannerGround } from "@/components/feedback/banner-ground";
import { triangleAlertGlyph } from "@/components/ui/icons";

type Marks = Pick<LoadSummary, "day" | "partial" | "stale">;

type DataBannersProps = {
  workspaceId: string;
  zone: string;
  marks: Marks;
  words: AnalysesWords["banners"];
};

const ACTION = "-my-1 ms-1 align-baseline";

export function DataBanners({
  workspaceId,
  zone,
  marks,
  words,
}: DataBannersProps) {
  const canLoads = useCan("loads.read");
  const canSources = useCan("sources.read");
  const { partial, stale } = marks;
  const partialLine = partial
    ? fillTemplate(words.partial, {
        loaded: partial.files_loaded,
        expected: partial.files_expected,
        day: formatShortDay(marks.day),
      })
    : "";
  return (
    <>
      {partial ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph}>
            <strong className="font-semibold">{words.partialLead}</strong>{" "}
            {partialLine}
            {canLoads ? (
              <Button asChild kind="tertiary" size="sm" className={ACTION}>
                <Link
                  href={hrefFor("analyses.dataHealth", {
                    workspaceId,
                    loadId: partial.load_id,
                  })}
                >
                  {words.openDataHealth}
                </Link>
              </Button>
            ) : null}
          </Banner>
        </BannerGround>
      ) : null}
      {stale ? (
        <BannerGround>
          <StaleBanner lead={words.staleLead}>
            {fillTemplate(words.stale, {
              day: formatInstantDayWithYear(stale.last_file_at, zone),
              time: formatClock(stale.last_file_at, zone),
            })}
            {canSources ? (
              <Button asChild kind="tertiary" size="sm" className={ACTION}>
                <Link href={hrefFor("settings.dataSources", { workspaceId })}>
                  {words.checkSources}
                </Link>
              </Button>
            ) : null}
          </StaleBanner>
        </BannerGround>
      ) : null}
    </>
  );
}
// The partial and stale banners of D1 and E6 (05 §11): files loaded of expected with "Open data health", and the last arrival.
