import { type ReactNode, useId } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import { personName, queueKey } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { WorkloadRow } from "../schemas/team-workload-schema";
import { TeamWorkloadCardLines } from "./team-workload-card-lines";
import { TeamWorkloadPersonButton } from "./team-workload-person-button";
import type { RowAccess } from "./team-workload-row";

type CardsProps = {
  rows: readonly WorkloadRow[];
  words: TeamWorkloadWords;
  now: number;
  person: string | null;
  access: RowAccess;
  onPerson: (id: string | null) => void;
  panel: (row: WorkloadRow, panelId: string) => ReactNode;
};

export function TeamWorkloadCards(props: CardsProps) {
  const { rows, words, now, person, access, onPerson, panel } = props;
  const panelId = useId();
  return (
    <ul aria-label={words.people.cards} className="flex flex-col gap-2 p-4">
      {rows.map((row) => {
        const key = queueKey(row);
        const open = person === key;
        const toggle = () => onPerson(open ? null : key);
        return (
          <li key={key}>
            <Card
              tone="flat"
              className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
            >
              <TeamWorkloadPersonButton
                {...{ row, words, open, panelId }}
                onToggle={toggle}
                className="font-semibold"
              />
              <TeamWorkloadCardLines {...{ row, words, now }} />
              {row.open_issues > 0 ? (
                <ActionButton
                  kind="tertiary"
                  size="sm"
                  allowed={access.allowed}
                  reason={access.reason}
                  aria-label={fillTemplate(words.queue.reassignPerson, {
                    name: personName(row, words),
                  })}
                  onClick={open ? undefined : toggle}
                >
                  {words.queue.reassign}
                </ActionButton>
              ) : null}
            </Card>
            {open ? panel(row, panelId) : null}
          </li>
        );
      })}
    </ul>
  );
}
// The People list on phones (H2 §10, the Tables board): a card per person with the counts, the longest wait and the turnaround.
