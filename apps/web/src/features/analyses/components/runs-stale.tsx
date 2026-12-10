import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";

import type { RunsWords } from "../lib/runs-words";
import type { RunList } from "../store/runs-store";

type RunsStaleProps = {
  stale: NonNullable<RunList["stale"]>;
  words: RunsWords;
  clock: ZoneClock;
};

export function RunsStale({ stale, words, clock }: RunsStaleProps) {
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
// E1's stale banner (E1 §8): "Stale data." with the last file's day and time and the usual time, as the API marks the list.
