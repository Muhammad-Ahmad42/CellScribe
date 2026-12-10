import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type SkeletonProps = HTMLAttributes<HTMLSpanElement>;

export function Skeleton({ className, ...rest }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={mergeClasses(
        "block animate-skeleton rounded-sm bg-surface-3",
        className,
      )}
      {...rest}
    />
  );
}
// The Skeleton (cs-skel): a pulsing block sized like the content it stands for.
