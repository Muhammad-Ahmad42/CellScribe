"use client";

import type { RunningCardsProps } from "../lib/running-props";
import { FirstReportCard } from "./first-report-card";
import { RunningMailboxCard } from "./running-mailbox-card";
import { RunningScheduleCard } from "./running-schedule-card";

export function RunningCards(props: RunningCardsProps) {
  return (
    <div className="grid grid-fit-stat-grid gap-4">
      <RunningMailboxCard {...props} />
      <RunningScheduleCard {...props} />
      <FirstReportCard {...props} />
    </div>
  );
}
// B7's three cards (B7 §4): the mailbox, the schedule and the first report, in E6's auto-fit grid.
