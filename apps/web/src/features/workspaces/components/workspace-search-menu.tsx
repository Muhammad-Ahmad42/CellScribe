"use client";

import type { ReactElement } from "react";

import { SearchMenu } from "@/components/overlays/search-menu";
import type { SearchMenuOption } from "@/components/overlays/use-search-menu";
import { fillTemplate } from "@/lib/format";

import { choiceName, roleDetail } from "../lib/choice-words";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import {
  matchesName,
  plural,
  type WorkspaceChoice,
} from "../lib/workspace-choices";
import { WorkspaceFooter } from "./workspace-footer";

type WorkspaceSearchMenuProps = {
  variant: "popover" | "sheet";
  trigger?: ReactElement;
  choices: WorkspaceChoice[];
  words: WorkspaceSwitcherWords;
  onChoose: (choice: WorkspaceChoice) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function optionsOf(
  choices: WorkspaceChoice[],
  words: WorkspaceSwitcherWords,
  sheet: boolean,
): SearchMenuOption[] {
  return choices.map((choice) => ({
    value: choice.id,
    label: choice.name,
    detail: sheet ? (choice.role ?? undefined) : roleDetail(choice, words),
    name: choiceName(choice, words, true),
    current: choice.current,
  }));
}

export function WorkspaceSearchMenu({
  variant,
  trigger,
  choices,
  words,
  onChoose,
  open,
  onOpenChange,
}: WorkspaceSearchMenuProps) {
  const choose = (id: string) => {
    const choice = choices.find((each) => each.id === id);
    if (choice) onChoose(choice);
  };
  return (
    <SearchMenu
      variant={variant}
      trigger={trigger}
      options={optionsOf(choices, words, variant === "sheet")}
      filter={matchesName}
      onChoose={choose}
      open={open}
      onOpenChange={onOpenChange}
      label={words.menuLabel}
      searchLabel={words.search.label}
      placeholder={words.search.placeholder}
      noMatch={(text) => fillTemplate(words.search.noMatch, { text })}
      shownStatus={(count) => plural(words.search.shown, count)}
      footer={
        <WorkspaceFooter
          words={words}
          size={variant === "sheet" ? "sheet" : "md"}
          onLeave={() => onOpenChange?.(false)}
        />
      }
      className="max-w-menu-wide"
    />
  );
}
// O1's search form (P95, 8 or more workspaces): the SearchMenu over the memberships, matched by name without accents.
