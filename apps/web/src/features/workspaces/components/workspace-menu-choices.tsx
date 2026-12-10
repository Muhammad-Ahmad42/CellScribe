"use client";

import { useRef } from "react";

import { useFocusOnOpen } from "../hooks/use-focus-on-open";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";
import { WorkspaceMenuChoice } from "./workspace-menu-choice";

type WorkspaceMenuChoicesProps = {
  choices: WorkspaceChoice[];
  words: WorkspaceSwitcherWords;
  onChoose: (choice: WorkspaceChoice) => void;
  onEscape: () => void;
};

export function WorkspaceMenuChoices({
  choices,
  words,
  onChoose,
  onEscape,
}: WorkspaceMenuChoicesProps) {
  const current = useRef<HTMLDivElement>(null);
  useFocusOnOpen(current);
  return choices.map((choice) => (
    <WorkspaceMenuChoice
      key={choice.id}
      ref={choice.current ? current : undefined}
      choice={choice}
      words={words}
      onChoose={onChoose}
      onEscape={onEscape}
    />
  ));
}
// O1's workspace items: one menuitemradio per membership, the current one checked and focused on open.
