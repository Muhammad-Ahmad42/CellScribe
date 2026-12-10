"use client";

import type { ReactNode } from "react";

import { onInlineMenuKey } from "@/components/overlays/inline-menu-keys";
import { MENU_PANEL } from "@/components/overlays/menu-panel";
import { mergeClasses } from "@/lib/styling/variants";

type StaticMenuProps = {
  label: string;
  head?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function StaticMenu({
  label,
  head,
  className,
  children,
}: StaticMenuProps) {
  return (
    <div className={mergeClasses(MENU_PANEL, className)}>
      {head}
      <div
        role="menu"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onInlineMenuKey}
        className="flex flex-col gap-menu-stack rounded-sm focus-visible:focus-ring"
      >
        {children}
      </div>
    </div>
  );
}
// An open menu drawn for the gallery with the Menu's panel, its head kept outside the menu role, which allows only menu items.
