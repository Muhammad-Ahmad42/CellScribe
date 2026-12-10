import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";

import type { SentWords } from "../lib/sent-replies-words";
import type { SentList } from "../store/sent-replies-store";

type SentRepliesStaleProps = {
  stale: NonNullable<SentList["stale"]>;
  words: SentWords;
  clock: ZoneClock;
};

export function SentRepliesStale({
  stale,
  words,
  clock,
}: SentRepliesStaleProps) {
  const body = fillTemplate(words.stale.body, {
    day: formatInstantDay(stale.last_file_at, clock.zone),
    time: formatClock(stale.last_file_at, clock.zone),
    usual: stale.usual_at ?? "",
  });
  return (
    <BannerGround>
      <StaleBanner lead={words.stale.lead}>{body}</StaleBanner>
    </BannerGround>
  );
}
// F6's stale banner (F6 §8): "Stale data." with the last file's day and time and the usual time, as the API marks the list.
