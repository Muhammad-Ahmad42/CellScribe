import Link from "next/link";

import { SeverityPill } from "@/components/ui/severity-pill";
import { TextLink } from "@/components/ui/text-link";
import { hrefFor } from "@/lib/navigation";

import { dayText, pairText } from "../lib/cell-page-figures";
import { verdictText } from "../lib/cell-page-issue-text";
import type { CellIssue } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageIssueCause } from "./cell-page-issue-cause";

type CellPageIssueCardsProps = {
  workspaceId: string;
  issues: CellIssue[];
  words: CellPageWords;
};

export function CellPageIssueCards(props: CellPageIssueCardsProps) {
  const { workspaceId, issues, words } = props;
  return (
    <ul className="flex flex-col divide-y divide-border">
      {issues.map((issue) => (
        <li key={issue.id} className="flex flex-col gap-2 px-card-inline py-3">
          <span className="flex items-center justify-between gap-2">
            <TextLink asChild>
              <Link
                href={hrefFor("worklist.issue", {
                  workspaceId,
                  issueId: issue.id,
                })}
              >
                {[dayText(issue.day), issue.kpi.name].join(" · ")}
              </Link>
            </TextLink>
            <SeverityPill
              ground
              severity={issue.severity}
              words={words.severity}
              size="sm"
            />
          </span>
          <span className="tabular-nums">
            {pairText(issue.value, issue.normal, issue.kpi.unit, words)}
          </span>
          <CellPageIssueCause issue={issue} words={words.issues} />
          <span className="text-meta text-text-muted">
            {verdictText(issue, words.issues)}
          </span>
        </li>
      ))}
    </ul>
  );
}
// D5's issue history on phones (D5 §10): one card a row, "{day} · {kpi}" with severity, now vs normal, the cause and the verdict.
