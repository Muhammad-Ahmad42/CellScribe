"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";

import { useReassign } from "../hooks/use-reassign";
import { useAssignees, useWorkloadQueue } from "../hooks/use-team-workload";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import { TeamWorkloadQueueBody } from "./team-workload-queue-body";

type PanelProps = {
  workspaceId: string;
  person: string;
  name: string;
  panelId: string;
  now: number;
  words: TeamWorkloadWords;
  access: AccessWords;
  onClose: () => void;
  onChanged: () => void;
};

export function TeamWorkloadQueuePanel(props: PanelProps) {
  const { workspaceId, person, name, panelId, now, words, access } = props;
  const read = useWorkloadQueue(workspaceId, person);
  const people = useAssignees(workspaceId, true);
  const { data, error } = read.resource;
  const { busy, reassign } = useReassign(workspaceId, person, words, access, {
    queue: read.retry,
    workload: props.onChanged,
  });
  const total = data?.total ?? 0;
  const head =
    person === "unassigned" ? words.queue.headUnassigned : words.queue.head;
  return (
    <section
      id={panelId}
      aria-label={fillTemplate(words.queue.region, { name })}
      onKeyDown={(event) => event.key === "Escape" && props.onClose()}
      className="flex flex-col gap-3 border-t border-border bg-surface-2 px-card-inline py-4"
    >
      <h3 className="text-label text-text-muted">
        {fillTemplate(head, { name, total })}
      </h3>
      {data ? (
        <TeamWorkloadQueueBody
          {...{ workspaceId, name, words, now, people, busy, total }}
          issues={data.data}
          onPick={reassign}
        />
      ) : error ? (
        <PartError
          nested
          title={words.queue.loadFailed}
          error={error}
          access={access}
          onRetry={read.retry}
        />
      ) : (
        <div aria-busy="true" className="flex flex-col gap-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      )}
    </section>
  );
}
// A person's queue under their row (H2 §4, §7): the issues with Reassign, its failure in place with Retry, and a skeleton while it loads.
