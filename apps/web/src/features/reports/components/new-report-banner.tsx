import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { CreateBanner } from "../lib/new-report-errors";

export function NewReportBanner({ banner }: { banner: CreateBanner | null }) {
  if (!banner) return null;
  const icon =
    banner.tone === "warning" ? triangleAlertGlyph : octagonAlertGlyph;
  return (
    <Banner role="alert" tone={banner.tone} icon={icon} compact>
      {banner.message}
    </Banner>
  );
}
// O10's banner slot above the foot (O10 §8): critical for a failed, timed-out or refused create, warning for a rate limit.
