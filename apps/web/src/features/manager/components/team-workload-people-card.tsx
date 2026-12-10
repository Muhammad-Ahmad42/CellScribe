"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph, inboxGlyph } from "@/components/ui/icons";
import { fillTemplate, formatClock } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useFlag } from "@/lib/session";

import { useMinWidth } from "../hooks/use-min-width";
import {
  useWorkloadPerson,
  useWorkloadSort,
} from "../hooks/use-workload-address";
import { reasonFor } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type {
  TeamWorkload,
  WorkloadRow,
} from "../schemas/team-workload-schema";
import { TeamWorkloadCards } from "./team-workload-cards";
import { TeamWorkloadQueuePanel } from "./team-workload-queue-panel";
import { TeamWorkloadSort } from "./team-workload-sort";
import { TeamWorkloadTable } from "./team-workload-table";

type PeopleCardProps = {
  workspaceId: string;
  workload: TeamWorkload;
  quiet: boolean;
  zone: string;
  now: number;
  words: TeamWorkloadWords;
  access: AccessWords;
  onChanged: () => void;
};

export function TeamWorkloadPeopleCard(props: PeopleCardProps) {
  const { workspaceId, workload, quiet, zone, now, words, access } = props;
  const wide = useMinWidth("tablet");
  const [sort, setSort] = useWorkloadSort();
  const [person, setPerson] = useWorkloadPerson();
  const linked = useCan("issues.read", { workspaceId });
  const v1 = useFlag("web_workspace");
  const allowed = workload.allowed_actions.includes("reassign");
  const rowAccess = {
    allowed,
    reason: reasonFor(workload.withheld_actions, "reassign"),
  };
  const panel = (row: WorkloadRow, panelId: string) => (
    <TeamWorkloadQueuePanel
      {...{ workspaceId, panelId, now, words, access }}
      person={row.person?.id ?? "unassigned"}
      name={row.person?.name ?? words.unassigned}
      onClose={() => setPerson(null)}
      onChanged={props.onChanged}
    />
  );
  const list = { rows: workload.rows, words, now, person, onPerson: setPerson };
  return (
    <Card padding="none" asChild className="overflow-clip">
      <section aria-label={words.people.title}>
        <div className="flex flex-wrap items-end justify-between gap-3 px-card-inline pt-4 pb-3">
          <div className="flex flex-col gap-1">
            <CardHead title={words.people.title} />
            <span className="text-meta text-text-muted">
              {fillTemplate(words.people.hint, {
                time: formatClock(workload.checked_at, zone),
                zone,
              })}
            </span>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            {quiet ? null : (
              <TeamWorkloadSort value={sort} words={words} onChange={setSort} />
            )}
            {linked && v1 ? (
              <Button asChild kind="tertiary">
                <Link href={hrefFor("worklist.issues", { workspaceId })}>
                  {words.people.openWorklist}
                  <Icon glyph={chevronRightGlyph} />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
        {quiet ? (
          <EmptyState
            icon={inboxGlyph}
            title={words.empty.title}
            description={words.empty.line}
          />
        ) : wide ? (
          <TeamWorkloadTable
            {...list}
            access={rowAccess}
            windowDays={workload.window_days}
            panel={panel}
          />
        ) : (
          <TeamWorkloadCards {...list} access={rowAccess} panel={panel} />
        )}
      </section>
    </Card>
  );
}
// The People card (H2 §4): its title, hint, sort and worklist link, then the table, or the list of cards on phones, or "No open work".
