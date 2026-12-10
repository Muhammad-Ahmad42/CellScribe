import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { JobsWords } from "../lib/jobs-words";

type FailedBannerProps = { words: JobsWords; count: number; rose: boolean };

export function FailedJobsBanner({ words, count, rose }: FailedBannerProps) {
  const { banners } = words;
  return (
    <BannerGround>
      <Banner
        tone="critical"
        icon={circleAlertGlyph}
        role={rose ? "alert" : undefined}
      >
        <strong className="font-semibold">
          {pluralTemplate(banners.failedLead, count)}
        </strong>{" "}
        {banners.failed}
      </Banner>
    </BannerGround>
  );
}
// F4's critical banner (F4 §8): how many jobs stopped after 3 attempts; an alert only when the count rises after load.
