"use client";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuLabel } from "@/components/overlays/menu-label";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import { reasonFor } from "../lib/team-workload-text";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { PersonRef, QueueIssue } from "../schemas/team-workload-schema";

type ReassignProps = {
  issue: QueueIssue;
  words: TeamWorkloadWords;
  people: readonly PersonRef[];
  busy: boolean;
  onPick: (person: PersonRef) => void;
};

export function TeamWorkloadReassign({
  issue,
  words,
  people,
  busy,
  onPick,
}: ReassignProps) {
  const { triage } = issue;
  const label = fillTemplate(words.queue.reassignCell, {
    cell: issue.cell.name,
  });
  if (!triage.allowed_actions.includes("assign")) {
    return (
      <ActionButton
        kind="tertiary"
        size="sm"
        allowed={false}
        reason={reasonFor(triage.withheld_actions, "assign")}
        aria-label={label}
      >
        {words.queue.reassign}
      </ActionButton>
    );
  }
  const others = people.filter((one) => one.id !== triage.assignee?.id);
  return (
    <Menu
      label={words.queue.assignTo}
      trigger={
        <Button
          kind="tertiary"
          size="sm"
          disabled={busy}
          aria-busy={busy || undefined}
          aria-label={label}
        >
          {words.queue.reassign}
        </Button>
      }
    >
      <MenuLabel>{words.queue.assignTo}</MenuLabel>
      {others.map((one) => (
        <MenuItem key={one.id} onSelect={() => onPick(one)}>
          {one.name}
        </MenuItem>
      ))}
    </Menu>
  );
}
// The Reassign menu of a queue row (H2 §7): the people to assign it to but its holder, or the button disabled with its reason.
