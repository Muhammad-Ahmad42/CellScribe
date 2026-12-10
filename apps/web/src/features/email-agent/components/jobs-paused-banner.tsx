import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { Button } from "@/components/ui/button";
import { fillTemplate, formatClock } from "@/lib/format";

import type { JobsWords } from "../lib/jobs-words";

type PausedBannerProps = {
  words: JobsWords;
  at: number;
  zone: string;
  onRefresh: () => void;
};

export function PausedJobsBanner(props: PausedBannerProps) {
  const { words, at, zone, onRefresh } = props;
  const { banners } = words;
  const time = formatClock(at, zone);
  return (
    <BannerGround>
      <StaleBanner lead={fillTemplate(banners.pausedLead, { time })}>
        <span className="inline-flex flex-wrap items-center gap-2">
          {banners.paused}
          <Button size="sm" onClick={onRefresh}>
            {banners.refresh}
          </Button>
        </span>
      </StaleBanner>
    </BannerGround>
  );
}
// F4's warning banner (F4 §8): live updates paused at a time, the queue may be behind, with a small "Refresh".
