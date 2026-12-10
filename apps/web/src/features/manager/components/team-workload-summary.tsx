"use client";

import { useId } from "react";

import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import { fillTemplate, formatCount } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";

import { minutesText, waitText } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { TeamWorkload } from "../schemas/team-workload-schema";

type SummaryProps = {
  workspaceId: string;
  workload: TeamWorkload;
  words: TeamWorkloadWords;
};

const LINE = "text-meta text-text-muted";

export function TeamWorkloadSummary({
  workspaceId,
  workload,
  words,
}: SummaryProps) {
  const { now } = useZoneClock(workspaceId);
  const ids = [useId(), useId(), useId()] as const;
  const { totals } = workload;
  const { cards } = words;
  const turnaround = totals.approval_turnaround_min;
  const oldest = totals.oldest_approval_since;
  return (
    <div className="grid grid-fit-kpi-grid gap-4">
      <StatCard
        as="article"
        labelId={ids[0]}
        label={cards.openIssues}
        figure={formatCount(totals.open_issues)}
        tint={totals.unassigned_issues > 0}
      >
        <span className={LINE}>
          {fillTemplate(cards.notAssigned, { count: totals.unassigned_issues })}
        </span>
      </StatCard>
      <StatCard
        as="article"
        labelId={ids[1]}
        label={cards.waiting}
        figure={formatCount(totals.approvals_waiting)}
      >
        <span className={LINE}>
          {oldest
            ? fillTemplate(cards.oldest, {
                time: waitText(words, oldest, now),
              })
            : cards.nothingWaiting}
        </span>
      </StatCard>
      <StatCard
        as="article"
        labelId={ids[2]}
        label={cards.turnaround}
        figure={minutesText(words, turnaround)}
      >
        {turnaround === null ? (
          <>
            <span className={LINE}>
              {fillTemplate(words.wait.noDecisions, {
                days: workload.window_days,
              })}
            </span>
            <Pill tone="outline" icon={statusUnknownGlyph}>
              {cards.notEnough}
            </Pill>
          </>
        ) : (
          <span className={LINE}>
            {fillTemplate(cards.median, { days: workload.window_days })}
          </span>
        )}
      </StatCard>
    </div>
  );
}
// H2's summary row (H2 §4): open issues with how many are not assigned, approvals waiting with the oldest, and the median turnaround.
