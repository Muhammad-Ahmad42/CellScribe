"use client";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { checkGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { VisitsWords } from "../lib/visits-words";
import type { Visit, VisitPerson } from "../schemas/visits-schema";

type VisitAssignMenuProps = {
  visit: Visit;
  people: readonly VisitPerson[];
  words: VisitsWords;
  onAssign: (person: VisitPerson) => void;
  block?: boolean;
};

function reasonOf(visit: Visit, hasPeople: boolean, words: VisitsWords) {
  const withheld = visit.withheld_actions[0];
  if (withheld) return withheld.reason;
  return hasPeople ? words.planReason : words.assign.none;
}

export function VisitAssignMenu(props: VisitAssignMenuProps) {
  const { visit, people, words, onAssign, block } = props;
  const again = Boolean(visit.assignee);
  const action = again ? "reassign" : "assign";
  const allowed = visit.allowed_actions.includes(action);
  const values = { code: visit.site.code };
  const name = fillTemplate(
    again ? words.assign.reassignName : words.assign.assignName,
    values,
  );
  const label = again ? words.assign.reassign : words.assign.assign;
  const mark = { "data-visit-assign": visit.id };
  if (!allowed || !people.length) {
    const reason = reasonOf(visit, people.length > 0, words);
    return (
      <ActionButton
        kind="tertiary"
        size="sm"
        block={block}
        allowed={false}
        reason={reason}
        aria-label={name}
        {...mark}
      >
        {label}
      </ActionButton>
    );
  }
  return (
    <Menu
      label={words.assign.menu}
      trigger={
        <Button
          kind="tertiary"
          size="sm"
          block={block}
          aria-label={name}
          {...mark}
        >
          {label}
        </Button>
      }
    >
      {people.map((person) => {
        const current = person.id === visit.assignee?.id;
        return (
          <MenuItem
            key={person.id}
            role="menuitemradio"
            aria-checked={current}
            icon={current ? checkGlyph : undefined}
            onSelect={() => onAssign(person)}
          >
            {person.name}
          </MenuItem>
        );
      })}
    </Menu>
  );
}
// A visit's Assign or Reassign (K13 §7): a disabled action with its reason, or the "Assign to" menu with the current engineer checked.
