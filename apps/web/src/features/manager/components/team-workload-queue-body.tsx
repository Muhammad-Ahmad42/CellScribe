"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useFlag } from "@/lib/session";

import { useMinWidth } from "../hooks/use-min-width";
import { TeamWorkloadQueueList } from "./team-workload-queue-list";
import {
  type QueueRowsProps,
  TeamWorkloadQueueTable,
} from "./team-workload-queue-table";

type BodyProps = QueueRowsProps & { total: number };

export function TeamWorkloadQueueBody(props: BodyProps) {
  const { workspaceId, issues, words, total } = props;
  const wide = useMinWidth("tablet");
  const linked = useCan("issues.read", { workspaceId });
  const v1 = useFlag("web_workspace");
  return (
    <>
      {issues.length === 0 ? (
        <p className="text-text-muted">{words.queue.empty}</p>
      ) : wide ? (
        <TeamWorkloadQueueTable {...props} />
      ) : (
        <TeamWorkloadQueueList {...props} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-meta text-text-muted">
        {total > issues.length ? (
          <span>
            {fillTemplate(words.queue.showing, {
              shown: issues.length,
              total,
            })}
          </span>
        ) : null}
        {linked && v1 ? (
          <Button asChild kind="tertiary" size="sm">
            <Link href={hrefFor("worklist.issues", { workspaceId })}>
              {words.queue.openAll}
            </Link>
          </Button>
        ) : null}
      </div>
    </>
  );
}
// The body of a queue panel (H2 §4): the issues as a table or cards, "Showing 10 of {total}" and the link to the worklist.
