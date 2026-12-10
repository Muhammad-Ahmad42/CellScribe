"use client";

import { DropdownMenu } from "radix-ui";
import type { ComponentProps } from "react";

import { mergeClasses } from "@/lib/styling/variants";

export function MenuLabel({
  className,
  ...rest
}: ComponentProps<typeof DropdownMenu.Label>) {
  return (
    <DropdownMenu.Label
      className={mergeClasses(
        "px-menu-item-pad pt-2 pb-1 text-label text-text-muted",
        className,
      )}
      {...rest}
    />
  );
}
// The MenuLabel (cs-menu-label): a Mist group label inside a menu.
