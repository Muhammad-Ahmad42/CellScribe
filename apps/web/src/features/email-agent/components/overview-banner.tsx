"use client";

import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { BannerView } from "../lib/overview-banners";
import { BannerLink } from "./banner-link";

type OverviewBannerProps = { banner: BannerView; href: string | null };

export function OverviewBanner({ banner, href }: OverviewBannerProps) {
  const link = href ? <BannerLink href={href}>{banner.link}</BannerLink> : null;
  if (banner.tone === "stale") {
    return (
      <StaleBanner lead={banner.lead}>
        {banner.text}
        {link}
      </StaleBanner>
    );
  }
  const critical = banner.tone === "critical";
  return (
    <Banner
      tone={banner.tone}
      icon={critical ? octagonAlertGlyph : triangleAlertGlyph}
      role={critical ? "alert" : "status"}
    >
      <strong className="font-semibold">{banner.lead}</strong> {banner.text}
      {link}
    </Banner>
  );
}
// One of F1's banners (F1 §8): a bold lead, its line and a link to data sources; the critical one is announced once through role alert.
