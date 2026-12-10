"use client";

import type { AnchorHTMLAttributes } from "react";

import { menuItemStyles } from "@/components/overlays/menu-panel";

type StaticMenuItemProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  "data-demo"?: "hover";
};

export function StaticMenuItem({
  role = "menuitem",
  className,
  ...rest
}: StaticMenuItemProps) {
  return (
    <a
      role={role}
      tabIndex={-1}
      className={menuItemStyles({ className })}
      {...rest}
    />
  );
}
// A menu row drawn in place for the gallery with the kit's MenuItem classes, outside a live Radix menu.
