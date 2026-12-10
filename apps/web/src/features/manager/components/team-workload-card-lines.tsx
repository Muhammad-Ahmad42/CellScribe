import { fillTemplate, pluralTemplate } from "@/lib/format";

import { minutesText, waitText } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { WorkloadRow } from "../schemas/team-workload-schema";

type LinesProps = {
  row: WorkloadRow;
  words: TeamWorkloadWords;
  now: number;
};

const LINE = "text-secondary tabular-nums";

export function TeamWorkloadCardLines({ row, words, now }: LinesProps) {
  const { summary } = words;
  const wait = row.longest_wait;
  const counts = [
    pluralTemplate(summary.issues, row.open_issues),
    pluralTemplate(summary.notes, row.notes_waiting),
    pluralTemplate(summary.approvals, row.approvals_waiting),
  ].join(" · ");
  const longest = fillTemplate(summary.longest, {
    wait: wait ? waitText(words, wait.since, now) : words.dash,
    kind: wait ? words.wait[wait.kind] : words.wait.none,
  });
  const turnaround = fillTemplate(summary.turnaround, {
    value: minutesText(words, row.approval_turnaround_min),
  });
  return (
    <>
      <span className={LINE}>{counts}</span>
      <span className={LINE}>{longest}</span>
      <span className={LINE}>{turnaround}</span>
    </>
  );
}
// The three lines of a person's card on phones (H2 §10): the counts, the longest wait with what waits, and the turnaround.
