import { Card } from "@/components/ui/card";
import { SeverityPill } from "@/components/ui/severity-pill";

import type { IssueRow } from "../lib/worklist-types";
import type { TopIssuesWords } from "../lib/worklist-words";
import { CauseSummary } from "./cause-summary";
import { IssueLink } from "./issue-link";
import { NowVsNormal } from "./now-vs-normal";

type TopIssuesListProps = {
  workspaceId: string;
  rows: readonly IssueRow[];
  words: TopIssuesWords;
};

export function TopIssuesList({
  workspaceId,
  rows,
  words,
}: TopIssuesListProps) {
  const { shared } = words;
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id}>
          <Card
            tone="flat"
            className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
          >
            <span className="flex items-center justify-between gap-2">
              <IssueLink
                workspaceId={workspaceId}
                issueId={row.id}
                className="font-semibold"
              >
                {row.cell_name}
              </IssueLink>
              <SeverityPill severity={row.severity} words={shared.severity} />
            </span>
            <span className="flex justify-between gap-2 text-secondary tabular-nums">
              <span>{row.kpi_name}</span>
              <span>
                <NowVsNormal
                  value={row.value}
                  normal={row.normal}
                  unit={row.unit}
                  missingReason={row.missing_reason}
                  words={shared}
                />
              </span>
            </span>
            <span className="text-secondary">
              <CauseSummary cause={row.likely_cause} words={shared} />
            </span>
          </Card>
        </li>
      ))}
    </ul>
  );
}
// D1's Top issues on phones (D1 §10, the Tables board): one card per issue with its severity, KPI, now against normal and cause.
