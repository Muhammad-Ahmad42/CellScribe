import type { HTMLAttributes, ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type VisuallyHiddenProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  children: ReactNode;
};

export function VisuallyHidden({
  className,
  children,
  ...rest
}: VisuallyHiddenProps) {
  return (
    <span className={mergeClasses("sr-only", className)} {...rest}>
      {children}
    </span>
  );
}
// Text for screen readers only (cs-sr, P14).
