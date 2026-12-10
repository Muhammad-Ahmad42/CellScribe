import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type BottomBarProps = HTMLAttributes<HTMLElement> & { label: string };

export function BottomBar({
  label,
  className,
  children,
  ...rest
}: BottomBarProps) {
  return (
    <nav
      aria-label={label}
      className={mergeClasses(
        "flex h-bottombar items-stretch justify-around border-t border-border bg-surface-1 px-2 py-1",
        className,
      )}
      {...rest}
    >
      {children}
    </nav>
  );
}
// The phone bottom bar (cs-bottombar): a 64-high navigation row that spreads its items evenly.
