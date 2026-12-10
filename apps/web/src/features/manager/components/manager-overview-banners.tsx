"use client";

import Link from "next/link";

import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  formatShortDay,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ManagerOverviewWords } from "../lib/manager-overview-words";
import type { ManagerOverview } from "../schemas/manager-overview-schema";

type BannersProps = {
  workspaceId: string;
  overview: ManagerOverview;
  zone: string;
  words: ManagerOverviewWords;
};

export function ManagerOverviewBanners({
  workspaceId,
  overview,
  zone,
  words,
}: BannersProps) {
  const loads = useCan("loads.read", { workspaceId });
  const sources = useCan("sources.read", { workspaceId });
  const { partial, stale, day } = overview;
  const { banners } = words;
  return (
    <>
      {partial ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph}>
            <strong className="font-semibold">{banners.partialLead}</strong>{" "}
            {fillTemplate(banners.partialBody, {
              loaded: partial.files_loaded,
              expected: partial.files_expected,
              day: day ? formatShortDay(day) : "",
            })}
            {loads ? (
              <Button asChild kind="tertiary" size="sm">
                <Link
                  href={hrefFor("analyses.dataHealth", {
                    workspaceId,
                    loadId: partial.load_id,
                  })}
                >
                  {banners.partialAction}
                </Link>
              </Button>
            ) : null}
          </Banner>
        </BannerGround>
      ) : null}
      {stale ? (
        <BannerGround>
          <StaleBanner lead={banners.staleLead}>
            {fillTemplate(banners.staleBody, {
              time: `${formatInstantDayWithYear(stale.last_file_at, zone)} · ${formatClock(stale.last_file_at, zone)}`,
            })}
            {sources ? (
              <Button asChild kind="tertiary" size="sm">
                <Link href={hrefFor("settings.dataSources", { workspaceId })}>
                  {banners.staleAction}
                </Link>
              </Button>
            ) : null}
          </StaleBanner>
        </BannerGround>
      ) : null}
    </>
  );
}
// H1's partial and stale banners (H1 §8): the files loaded for the day and the last file's arrival, each with a link to its page.
