import Link from "next/link";

import { Card } from "@/components/ui/card";
import { SeverityPill } from "@/components/ui/severity-pill";
import { TOUCH_AREA } from "@/components/ui/touch-target";
import { hrefFor } from "@/lib/navigation";

import { waitText } from "../lib/team-workload-text";
import { TeamWorkloadReassign } from "./team-workload-reassign";
import type { QueueRowsProps } from "./team-workload-queue-table";

export function TeamWorkloadQueueList(props: QueueRowsProps) {
  const { workspaceId, issues, words, now, people, busy, onPick } = props;
  return (
    <ul className="flex flex-col gap-2">
      {issues.map((issue) => (
        <li key={issue.issue_id}>
          <Card
            tone="flat"
            className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
          >
            <span className="flex items-center justify-between gap-2">
              <Link
                href={hrefFor("worklist.issue", {
                  workspaceId,
                  issueId: issue.issue_id,
                })}
                className={`${TOUCH_AREA} rounded-sm font-semibold text-primary-text underline focus-visible:focus-ring`}
              >
                {issue.cell.name}
              </Link>
              <SeverityPill
                severity={issue.severity}
                words={words.queue.severities}
              />
            </span>
            <span className="flex justify-between gap-2 text-secondary tabular-nums">
              <span>{issue.kpi.name}</span>
              <span>{waitText(words, issue.waiting_since, now)}</span>
            </span>
            <TeamWorkloadReassign
              {...{ issue, words, people }}
              busy={busy === issue.issue_id}
              onPick={(person) => onPick(issue, person)}
            />
          </Card>
        </li>
      ))}
    </ul>
  );
}
// A person's queue on phones (H2 §10): a card per issue, with Reassign under it.
