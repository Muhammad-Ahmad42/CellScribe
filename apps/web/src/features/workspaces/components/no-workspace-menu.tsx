"use client";

import Link from "next/link";
import type { ReactElement } from "react";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";

import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import { NoWorkspaceText } from "./no-workspace-text";

type NoWorkspaceMenuProps = {
  trigger: ReactElement;
  words: WorkspaceSwitcherWords;
  manageHref: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NoWorkspaceMenu({
  trigger,
  words,
  manageHref,
  open,
  onOpenChange,
}: NoWorkspaceMenuProps) {
  return (
    <Menu
      trigger={trigger}
      label={words.menuLabel}
      align="start"
      wide
      open={open}
      onOpenChange={onOpenChange}
    >
      <NoWorkspaceText words={words} admin={manageHref !== null} />
      {manageHref ? (
        <MenuItem
          asChild
          trailing={
            <Icon glyph={chevronRightGlyph} className="text-text-muted" />
          }
        >
          <Link href={manageHref}>{words.empty.manage}</Link>
        </MenuItem>
      ) : null}
    </Menu>
  );
}
// O1's empty form (C1 §4.5): no membership; an organisation admin gets Manage workspaces (I1), anyone else the ask-your-admin line.
