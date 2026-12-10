"use client";

import Link from "next/link";

import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { dataDay } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { TeamWorkload } from "../schemas/team-workload-schema";

type BannersProps = {
  workspaceId: string;
  workload: TeamWorkload;
  zone: string;
  words: TeamWorkloadWords;
};

export function TeamWorkloadBanners({
  workspaceId,
  workload,
  zone,
  words,
}: BannersProps) {
  const loads = useCan("loads.read", { workspaceId });
  const sources = useCan("sources.read", { workspaceId });
  const { partial, stale } = workload;
  const { banners } = words;
  const viewOnly = !workload.allowed_actions.includes("reassign");
  return (
    <>
      {partial ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph}>
            <strong className="font-semibold">{banners.partialLead}</strong>{" "}
            {fillTemplate(banners.partialBody, {
              loaded: partial.files_loaded,
              expected: partial.files_expected,
              day: dataDay(workload.checked_at, zone),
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
      {viewOnly ? (
        <BannerGround>
          <ViewOnlyBanner lead={words.viewOnly.lead}>
            {words.viewOnly.body}
          </ViewOnlyBanner>
        </BannerGround>
      ) : null}
    </>
  );
}
// H2's banners (H2 §8): partial and stale data with their links, and View only when the API withholds reassigning.
