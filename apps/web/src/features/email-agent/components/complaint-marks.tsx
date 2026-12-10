import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import { rangeText } from "../lib/complaint-text";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type ComplaintMarksProps = {
  complaint: Complaint;
  words: ComplaintWords;
  zone: string;
};

export function ComplaintMarks({
  complaint,
  words,
  zone,
}: ComplaintMarksProps) {
  const { partial, stale, time } = words.view;
  const { coverage } = complaint;
  const missing = rangeText(coverage.days_missing, time);
  const covered = rangeText(coverage.days_checked, time) ?? words.dash;
  const mark = complaint.stale;
  return (
    <>
      {missing ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">{partial.lead}</strong>{" "}
          {fillTemplate(partial.line, { missing, covered })}
        </Banner>
      ) : null}
      {mark ? (
        <BannerGround>
          <StaleBanner lead={stale.lead}>
            {fillTemplate(stale.body, {
              day: formatInstantDay(mark.last_file_at, zone),
              time: formatClock(mark.last_file_at, zone),
            })}
          </StaleBanner>
        </BannerGround>
      ) : null}
    </>
  );
}
// The partial-data and stale banners under the release banner (F8 §8): the missing days and what the checks cover, and the last file.
