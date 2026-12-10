"use client";

import { useRef } from "react";

import { useFocusOnOpen } from "../hooks/use-focus-on-open";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";
import { WorkspaceSheetRow } from "./workspace-sheet-row";

type WorkspaceSheetRowsProps = {
  choices: WorkspaceChoice[];
  words: WorkspaceSwitcherWords;
  onChoose: (choice: WorkspaceChoice) => void;
};

export function WorkspaceSheetRows({
  choices,
  words,
  onChoose,
}: WorkspaceSheetRowsProps) {
  const current = useRef<HTMLButtonElement>(null);
  useFocusOnOpen(current);
  return (
    <ul aria-label={words.menuLabel} className="flex flex-col gap-menu-stack">
      {choices.map((choice) => (
        <li key={choice.id} className="flex">
          <WorkspaceSheetRow
            ref={choice.current ? current : undefined}
            choice={choice}
            words={words}
            onChoose={onChoose}
          />
        </li>
      ))}
    </ul>
  );
}
// O1's phone rows (Glass board): one per membership, the current one checked and focused when the sheet opens.
