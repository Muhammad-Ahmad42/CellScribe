"use client";

import type { ReactElement, ReactNode } from "react";

import { Sheet } from "@/components/overlays/sheet";

import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import { SEARCH_FROM, type WorkspaceChoice } from "../lib/workspace-choices";
import { WorkspaceFooter } from "./workspace-footer";
import { WorkspaceSearchMenu } from "./workspace-search-menu";
import { WorkspaceSheetRows } from "./workspace-sheet-rows";

type WorkspaceSheetProps = {
  trigger: ReactElement;
  choices: WorkspaceChoice[];
  words: WorkspaceSwitcherWords;
  onChoose: (choice: WorkspaceChoice) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  empty?: ReactNode;
};

export function WorkspaceSheet({
  trigger,
  choices,
  words,
  onChoose,
  open,
  onOpenChange,
  empty,
}: WorkspaceSheetProps) {
  const list =
    choices.length >= SEARCH_FROM ? (
      <WorkspaceSearchMenu
        variant="sheet"
        choices={choices}
        words={words}
        onChoose={onChoose}
        onOpenChange={onOpenChange}
      />
    ) : (
      <>
        <WorkspaceSheetRows
          choices={choices}
          words={words}
          onChoose={onChoose}
        />
        <WorkspaceFooter
          words={words}
          size="sheet"
          onLeave={() => onOpenChange(false)}
        />
      </>
    );
  return (
    <Sheet
      trigger={trigger}
      title={words.sheetTitle}
      heading="label"
      open={open}
      onOpenChange={onOpenChange}
    >
      {choices.length === 0 ? empty : list}
    </Sheet>
  );
}
// O1's phone form (Glass board): the sheet from the foot with the rows, the search from 8 workspaces, or the empty form.
