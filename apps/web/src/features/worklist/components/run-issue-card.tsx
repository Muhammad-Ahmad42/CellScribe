import Link from "next/link";

import { Card } from "@/components/ui/card";
import { SeverityPill } from "@/components/ui/severity-pill";
import { hrefFor } from "@/lib/navigation";

import { fillWords } from "../lib/format-figures";
import { impactText } from "../lib/impact-text";
import type { IssueRow } from "../lib/worklist-types";
import type { RunIssuesWords } from "../lib/worklist-words";
import { CauseMeter } from "./cause-meter";
import { noteWord } from "./note-mark";
import { NowVsNormal } from "./now-vs-normal";
import { RankCell } from "./run-issue-cells";

type RunIssueCardProps = {
  workspaceId: string;
  row: IssueRow;
  words: RunIssuesWords;
};

export function RunIssueCard({ workspaceId, row, words }: RunIssueCardProps) {
  const { shared, own } = words;
  const target = { workspaceId, issueId: row.id };
  return (
    <Card
      asChild
      clickable
      tone="flat"
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3 text-text no-underline"
    >
      <Link href={hrefFor("worklist.issue", target)}>
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <RankCell row={row} words={words} />
            <span className="font-semibold">{row.cell_name}</span>
          </span>
          <SeverityPill severity={row.severity} words={shared.severity} />
        </span>
        <span className="flex justify-between gap-2 text-secondary tabular-nums">
          <span>{row.kpi_name}</span>
          <span>
            <NowVsNormal
              plain
              value={row.value}
              normal={row.normal}
              unit={row.unit}
              missingReason={row.missing_reason}
              words={shared}
            />
          </span>
        </span>
        <CauseMeter withWord row={row} words={words} />
        <span className="text-meta text-text-muted tabular-nums">
          {fillWords(own.cardLine, {
            impact: impactText(row, shared) ?? shared.dash,
            note: noteWord(row.note, shared),
          })}
        </span>
      </Link>
    </Card>
  );
}
// One issue on a phone (E6 §10, §11; the Tables board): a card that is a link to D4 and lifts: rank and cell, KPI, cause, impact, note.
