import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { SeverityPill } from "@/components/ui/severity-pill";
import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { dayText, fill, pairText } from "../lib/cell-page-figures";
import type { CellDetail, CellOpenIssue } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageDayIssuesProps = {
  workspaceId: string;
  cell: CellDetail;
  issues: CellOpenIssue[];
  words: CellPageWords;
  onOpenAll: () => void;
};

export function CellPageDayIssues(props: CellPageDayIssuesProps) {
  const { workspaceId, cell, issues, words, onOpenAll } = props;
  const { dayIssues } = words;
  const day = cell.as_of_day ? dayText(cell.as_of_day) : dayIssues.noDay;
  const title = fill(dayIssues.title, { day });
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-label={title}>
        <CardHead title={title} />
        {issues.length === 0 ? (
          <p className="flex flex-col gap-1">
            <span className="font-semibold">
              {fill(dayIssues.none, { day })}
            </span>
            <span className="text-meta text-text-muted">
              {fill(dayIssues.noneLine, { cell: displayName(cell.name) })}
            </span>
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {issues.map((issue) => (
              <li
                key={issue.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="flex min-w-0 flex-col">
                  <TextLink asChild>
                    <Link
                      href={hrefFor("worklist.issue", {
                        workspaceId,
                        issueId: issue.id,
                      })}
                    >
                      {issue.kpi.name}
                    </Link>
                  </TextLink>
                  <span className="text-meta text-text-muted tabular-nums">
                    {pairText(issue.value, issue.normal, issue.kpi.unit, words)}
                  </span>
                </span>
                <SeverityPill
                  ground
                  severity={issue.severity}
                  words={words.severity}
                  size="sm"
                />
              </li>
            ))}
          </ul>
        )}
        <Button
          kind="tertiary"
          size="sm"
          className="-ms-3 self-start"
          onClick={onOpenAll}
        >
          {dayIssues.openAll}
        </Button>
      </section>
    </Card>
  );
}
// D5's Issues on {day} (D5 §4): the cell's issues that day, each a link to D4 with now vs normal and severity, and "Open all issues".
