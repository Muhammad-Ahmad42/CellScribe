import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { LicenceBannerView } from "../lib/licence-view";

export function LicenceBanner({ banner }: { banner: LicenceBannerView }) {
  const critical = banner.tone === "critical";
  return (
    <BannerGround>
      <Banner
        tone={banner.tone}
        icon={critical ? octagonAlertGlyph : triangleAlertGlyph}
        role="status"
      >
        <strong className="font-semibold">{banner.lead}</strong>{" "}
        {banner.message}
      </Banner>
    </BannerGround>
  );
}
// J19's banner (J19 §8): the expiring warning, or the grace and read-only criticals, with the bold lead and the next step.
