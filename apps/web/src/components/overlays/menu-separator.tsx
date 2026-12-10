"use client";

import { DropdownMenu } from "radix-ui";
import type { ComponentProps } from "react";

import { mergeClasses } from "@/lib/styling/variants";

export function MenuSeparator({
  className,
  ...rest
}: ComponentProps<typeof DropdownMenu.Separator>) {
  return (
    <DropdownMenu.Separator
      className={mergeClasses(
        "mx-menu-pad my-1 h-hairline shrink-0 bg-glass-line",
        className,
      )}
      {...rest}
    />
  );
}
// The MenuSeparator (cs-menu-sep): a glass hairline between groups of a menu.
