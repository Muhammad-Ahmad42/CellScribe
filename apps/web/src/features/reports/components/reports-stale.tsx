import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";

import type { ReportListWords } from "../lib/report-list-words";
import type { ReportList } from "../store/reports-list-store";

type ReportsStaleProps = {
  stale: NonNullable<ReportList["stale"]>;
  words: ReportListWords;
  clock: ZoneClock;
};

export function ReportsStale({ stale, words, clock }: ReportsStaleProps) {
  const { zone } = clock;
  const body = fillTemplate(words.stale.body, {
    day: formatInstantDay(stale.last_file_at, zone),
    time: formatClock(stale.last_file_at, zone),
    usual: stale.usual_at ?? "",
  });
  return (
    <BannerGround>
      <StaleBanner lead={words.stale.lead}>{body}</StaleBanner>
    </BannerGround>
  );
}
// G1's stale banner (G1 §8): "Stale data." with the last file's day and time and the usual time, as the API marks the list.
