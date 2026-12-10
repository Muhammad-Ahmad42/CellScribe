import type { HTMLAttributes, ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type TagProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  children: ReactNode;
};

export function Tag({ className, children, ...rest }: TagProps) {
  return (
    <span
      className={mergeClasses(
        "inline-flex h-tag items-center rounded-sm bg-surface-3 px-tag-pad text-mark text-text-muted",
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
// The Tag (cs-tag): a small label on a quiet surface.
