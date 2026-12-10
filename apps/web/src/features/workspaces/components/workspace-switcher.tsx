"use client";

import { useState } from "react";

import { WorkspaceButton } from "@/components/layout/workspace-button";
import { fillTemplate } from "@/lib/format";

import { useWorkspaceSwitcher } from "../hooks/use-workspace-switcher";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import { SEARCH_FROM, type WorkspaceChoice } from "../lib/workspace-choices";
import { NoWorkspaceMenu } from "./no-workspace-menu";
import { NoWorkspaceText } from "./no-workspace-text";
import { WorkspaceMenu } from "./workspace-menu";
import { WorkspaceSearchMenu } from "./workspace-search-menu";
import { WorkspaceSheet } from "./workspace-sheet";

export type WorkspaceSwitcherProps = {
  words: WorkspaceSwitcherWords;
  defaultOpen?: "menu" | "sheet";
};

export function WorkspaceSwitcher({
  words,
  defaultOpen,
}: WorkspaceSwitcherProps) {
  const state = useWorkspaceSwitcher();
  const [menuOpen, setMenuOpen] = useState(defaultOpen === "menu");
  const [sheetOpen, setSheetOpen] = useState(defaultOpen === "sheet");
  const name = state.current?.name ?? state.organisation?.name ?? "";
  const label = fillTemplate(words.trigger, { workspace: name });
  const button = (
    <WorkspaceButton
      name={name}
      label={label}
      className="hidden tablet:inline-flex"
    />
  );
  const mark = (
    <WorkspaceButton
      name={name}
      label={label}
      compact
      className="tablet:hidden"
    />
  );
  const choose = (choice: WorkspaceChoice) => {
    if (state.choose(choice)) return;
    setMenuOpen(false);
    setSheetOpen(false);
  };
  const shared = { words, choices: state.choices, onChoose: choose };
  const menu = { open: menuOpen, onOpenChange: setMenuOpen };
  const desktop =
    state.choices.length === 0 ? (
      <NoWorkspaceMenu
        trigger={button}
        words={words}
        manageHref={state.manageHref}
        {...menu}
      />
    ) : state.choices.length >= SEARCH_FROM ? (
      <WorkspaceSearchMenu
        variant="popover"
        trigger={button}
        {...shared}
        {...menu}
      />
    ) : (
      <WorkspaceMenu trigger={button} {...shared} {...menu} />
    );
  return (
    <>
      {desktop}
      <WorkspaceSheet
        trigger={mark}
        {...shared}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        empty={
          <NoWorkspaceText words={words} admin={state.manageHref !== null} />
        }
      />
    </>
  );
}
// O1 (C1 §9, §10): the workspace button opens the menu, search or empty form from 768; below it the mark opens the sheet.
