"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuSeparator } from "@/components/overlays/menu-separator";
import { IconButton } from "@/components/ui/icon-button";
import { bellGlyph, logOutGlyph, userGlyph } from "@/components/ui/icons";
import { useFrameWorkspace } from "@/lib/frame";
import { hrefFor } from "@/lib/navigation";
import { type Me, type MeWorkspace, useMe } from "@/lib/session";

import { useSignOut } from "../hooks/use-sign-out";
import { fill } from "../lib/fill";
import { initialsOf, type UserMenuWords } from "../lib/user-menu-words";
import { AppearanceItems } from "./appearance-items";
import { headDescription, UserMenuHead } from "./user-menu-head";

export type UserMenuProps = { words: UserMenuWords; defaultOpen?: boolean };

function headLine(
  me: Me | null,
  workspace: MeWorkspace | null,
  words: UserMenuWords,
): string | null {
  if (workspace) {
    return fill(words.headLine, {
      role: workspace.role,
      workspace: workspace.name,
    });
  }
  const administered = me?.organisations.find(({ is_admin }) => is_admin);
  return administered
    ? fill(words.organisationAdmin, { organisation: administered.name })
    : null;
}

export function UserMenu({ words, defaultOpen }: UserMenuProps) {
  const me = useMe();
  const workspace = useFrameWorkspace();
  const { busy, signOut } = useSignOut(words);
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const name = me?.user.display_name ?? "";
  const headId = useId();
  const line = headLine(me, workspace, words);
  const search: Record<string, string> = workspace
    ? { workspace: workspace.id }
    : {};
  return (
    <>
      <Menu
        trigger={
          <IconButton
            avatar={initialsOf(name)}
            label={words.trigger}
            aria-busy={busy || undefined}
          />
        }
        label={words.menuLabel}
        open={open}
        onOpenChange={setOpen}
        describedBy={headDescription(headId, line)}
        align="end"
        className="w-menu-account max-w-(--radix-dropdown-menu-content-available-width)"
      >
        <UserMenuHead
          id={headId}
          name={name}
          line={line}
          onEscape={() => setOpen(false)}
        />
        <MenuSeparator />
        <MenuItem asChild icon={userGlyph}>
          <Link href={hrefFor("account.profile")}>{words.profile}</Link>
        </MenuItem>
        <MenuItem asChild icon={bellGlyph}>
          <Link href={hrefFor("account.notifications", {}, search)}>
            {words.preferences}
          </Link>
        </MenuItem>
        <AppearanceItems words={words} />
        <MenuSeparator />
        <MenuItem icon={logOutGlyph} onSelect={() => void signOut()}>
          {words.signOut}
        </MenuItem>
      </Menu>
      <span role="status" className="sr-only">
        {busy ? words.signingOut : null}
      </span>
    </>
  );
}
// O2 (Glass board): the account button opens the person, the role, Profile, Notification preferences, theme, solid surfaces and Sign out.
