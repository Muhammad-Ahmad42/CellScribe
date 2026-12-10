import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { BrandingBanner as Shown } from "../lib/branding-failure";

export function BrandingBanner({ banner }: { banner: Shown }) {
  const critical = banner.tone === "critical";
  return (
    <BannerGround>
      <Banner
        tone={banner.tone}
        icon={critical ? octagonAlertGlyph : triangleAlertGlyph}
        role={critical ? "alert" : "status"}
      >
        {banner.lead ? (
          <strong className="font-semibold">{banner.lead}</strong>
        ) : null}{" "}
        {banner.message}
      </Banner>
    </BannerGround>
  );
}
// J20's save banners (J20 §8): the partial save and the conflict in warning, a failed or refused save in critical, on their panel.
