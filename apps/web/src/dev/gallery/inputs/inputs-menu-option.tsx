"use client";

import { menuItemStyles } from "@/components/overlays/menu-panel";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

type Props = { label: string; selected: boolean };

export function InputsMenuOption({ label, selected }: Props) {
  return (
    <div
      role="option"
      aria-selected={selected}
      data-highlighted={selected ? "" : undefined}
      className={menuItemStyles({ className: "justify-between" })}
    >
      {label}
      {selected ? (
        <Icon glyph={checkGlyph} className="text-primary-text" />
      ) : null}
    </div>
  );
}
// The Inputs board's open list option: the menu item's look drawn statically, selected or not.
