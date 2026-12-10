import type { HTMLAttributes, ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type KbdProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  children: ReactNode;
};

export function Kbd({ className, children, ...rest }: KbdProps) {
  return (
    <kbd
      className={mergeClasses(
        "inline-flex h-kbd items-center rounded-kbd border border-b-(length:--kbd-edge) border-border-strong bg-surface-1 px-kbd-pad font-sans text-mark text-text-muted",
        className,
      )}
      {...rest}
    >
      {children}
    </kbd>
  );
}
// The Kbd (cs-kbd): a key name with its heavier bottom edge.
