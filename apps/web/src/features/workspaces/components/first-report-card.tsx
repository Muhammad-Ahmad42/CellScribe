"use client";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import { firstReportTime } from "../lib/running-lines";
import type { RunningCardsProps } from "../lib/running-props";
import { RunningCard } from "./running-card";
import { RunningPartMissing } from "./running-part-missing";

const LINE = "text-secondary text-text-muted";

export function FirstReportCard(props: RunningCardsProps) {
  const { setup, zone, words } = props;
  const { schedules, first_report_at: at } = setup.running;
  if (!schedules) {
    return (
      <RunningCard label={words.firstReport} tint>
        <RunningPartMissing {...props} />
      </RunningCard>
    );
  }
  return (
    <RunningCard label={words.firstReport} tint>
      {at ? (
        <>
          <span className="text-head-count tabular-nums">
            {firstReportTime(at, zone, words)}
            <VisuallyHidden>
              {fillTemplate(words.zoneHidden, { zone })}
            </VisuallyHidden>
          </span>
          <p className={LINE}>{words.firstReportLine}</p>
        </>
      ) : (
        <>
          <span className="text-head-count">{words.dash}</span>
          <p className={LINE}>{words.noSchedule}</p>
        </>
      )}
    </RunningCard>
  );
}
// B7's First report card (B7 §4, §8): when it goes out, with the zone for screen readers, or a dash with its reason.
