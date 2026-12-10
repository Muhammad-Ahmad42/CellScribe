import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

export function FilterSlot({
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={mergeClasses("flex h-control items-center", className)}
      {...rest}
    />
  );
}
// The FilterSlot: a control-high slot that centres a shorter control on a filter bar's line.
