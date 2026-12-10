"use client";

import Link from "next/link";

import { menuItemStyles } from "@/components/overlays/menu-panel";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { WorkspaceSwitcherWords } from "../lib/switcher-words";

type WorkspaceFooterProps = {
  words: WorkspaceSwitcherWords;
  size: "md" | "sheet";
  onLeave?: () => void;
};

export function WorkspaceFooter({
  words,
  size,
  onLeave,
}: WorkspaceFooterProps) {
  return (
    <>
      <span
        aria-hidden="true"
        className="mx-menu-pad my-1 h-hairline shrink-0 bg-glass-line"
      />
      <Link
        href={hrefFor("onboarding.chooseWorkspace")}
        className={menuItemStyles({ size })}
        onClick={onLeave}
      >
        {words.allWorkspaces}
        <Icon glyph={chevronRightGlyph} className="ms-auto text-text-muted" />
      </Link>
      <p className="px-menu-item-pad pt-1 pb-menu-pad text-meta text-text-muted">
        {words.note}
      </p>
    </>
  );
}
// The foot of O1's search and sheet forms: a hairline, the All workspaces link in the menu item's look, and the note.
