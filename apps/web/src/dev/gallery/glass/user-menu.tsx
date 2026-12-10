"use client";

import { Menu } from "@/components/overlays/menu";
import { MenuChoiceItem } from "@/components/overlays/menu-choice-item";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuSeparator } from "@/components/overlays/menu-separator";
import { bellGlyph, logOutGlyph, userGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

export type UserMenuWords = Record<
  | "label"
  | "name"
  | "role"
  | "profile"
  | "preferences"
  | "theme"
  | "light"
  | "dark"
  | "signOut",
  string
>;

export function UserMenu({ words }: { words: UserMenuWords }) {
  return (
    <Menu
      inline
      label={words.label}
      className="absolute end-(--doc-glass-menu-end) top-(--doc-glass-menu-top) w-(--doc-glass-menu-width)"
    >
      <div className="flex flex-col p-(--doc-glass-menu-head-pad)">
        <span className="font-semibold">{words.name}</span>
        <span className={doc.note}>{words.role}</span>
      </div>
      <MenuSeparator />
      <MenuItem asChild icon={userGlyph}>
        <a href="#profile">{words.profile}</a>
      </MenuItem>
      <MenuItem asChild icon={bellGlyph} data-demo="hover">
        <a href="#preferences">{words.preferences}</a>
      </MenuItem>
      <MenuChoiceItem
        label={words.theme}
        value="light"
        onValueChange={() => undefined}
        options={[
          { value: "light", label: words.light },
          { value: "dark", label: words.dark },
        ]}
      />
      <MenuSeparator />
      <MenuItem asChild icon={logOutGlyph}>
        <a href="#sign-out">{words.signOut}</a>
      </MenuItem>
    </Menu>
  );
}
// The Glass board's user menu, open in place under the account button with Notification preferences pinned in hover.
