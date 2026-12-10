"use client";

import type { ReactNode } from "react";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuLabel } from "@/components/overlays/menu-label";
import { MenuSeparator } from "@/components/overlays/menu-separator";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import type { PersonRef } from "../lib/worklist-page-types";
import type { TriageMenuWords } from "../lib/worklist-page-words";

type WorklistAssignMenuProps = {
  trigger: ReactNode;
  people: readonly PersonRef[];
  me: string | null;
  current: string | null;
  words: TriageMenuWords;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onPick: (person: PersonRef | null) => void;
};

export function WorklistAssignMenu(props: WorklistAssignMenuProps) {
  const { people, me, current, words, onPick } = props;
  const mine = people.find((person) => person.id === me);
  const others = people.filter((person) => person.id !== me);
  const mark = (id: string) =>
    id === current ? <Icon glyph={checkGlyph} size="sm" /> : undefined;
  return (
    <Menu
      trigger={props.trigger}
      label={words.assignTo}
      open={props.open}
      onOpenChange={props.onOpenChange}
      wide
    >
      <MenuLabel>{words.assignTo}</MenuLabel>
      {mine ? (
        <MenuItem trailing={mark(mine.id)} onSelect={() => onPick(mine)}>
          {words.assignMe}
        </MenuItem>
      ) : null}
      {others.map((person) => (
        <MenuItem
          key={person.id}
          trailing={mark(person.id)}
          onSelect={() => onPick(person)}
        >
          {person.name}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem onSelect={() => onPick(null)}>{words.unassign}</MenuItem>
    </Menu>
  );
}
// D2's and O16's Assign menu (D2 §7): "Assign to me", the triage team by name with the current one checked, and "Unassign".
