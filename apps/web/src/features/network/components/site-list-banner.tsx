"use client";

import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { Gate } from "@/lib/permissions";

import type { NetworkHealthWords } from "../lib/network-health-words";
import { HealthLink } from "./health-link";

type SiteListBannerProps = {
  workspaceId: string;
  count: number;
  words: NetworkHealthWords;
};

export function SiteListBanner({
  workspaceId,
  count,
  words,
}: SiteListBannerProps) {
  const { banner } = words.sites;
  return (
    <Banner tone="info" compact icon={infoGlyph}>
      <strong className="font-semibold">
        {pluralTemplate(banner.lead, count)}
      </strong>{" "}
      {banner.body}
      <Gate flag="sites_and_cells">
        <HealthLink
          className="-my-1 ms-1 text-text underline"
          href={hrefFor("settings.sites", { workspaceId })}
          label={banner.action}
          capability="cells.read"
          reason={words.banners.needs}
        />
      </Gate>
    </Banner>
  );
}
// The sites list's banner (D6 §8): "{count} sites have no coordinates," and why the map leaves them out, with "Open sites and cells".
