"use client";

import Link from "next/link";
import type { ReactElement } from "react";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuSeparator } from "@/components/overlays/menu-separator";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";
import { WorkspaceMenuChoices } from "./workspace-menu-choices";

type WorkspaceMenuProps = {
  trigger: ReactElement;
  choices: WorkspaceChoice[];
  words: WorkspaceSwitcherWords;
  onChoose: (choice: WorkspaceChoice) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function WorkspaceMenu({
  trigger,
  choices,
  words,
  onChoose,
  open,
  onOpenChange,
}: WorkspaceMenuProps) {
  return (
    <Menu
      trigger={trigger}
      label={words.menuLabel}
      align="start"
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-menu-wide"
    >
      <WorkspaceMenuChoices
        choices={choices}
        words={words}
        onChoose={onChoose}
        onEscape={() => onOpenChange(false)}
      />
      <MenuSeparator />
      <MenuItem
        asChild
        trailing={
          <Icon glyph={chevronRightGlyph} className="text-text-muted" />
        }
      >
        <Link href={hrefFor("onboarding.chooseWorkspace")}>
          {words.allWorkspaces}
        </Link>
      </MenuItem>
      <p className="px-menu-item-pad pt-1 pb-menu-pad text-meta text-text-muted">
        {words.note}
      </p>
    </Menu>
  );
}
// O1's menu form (1 to 7 workspaces): the workspace items, then All workspaces and the note under a separator.
