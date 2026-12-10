import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

export function FilterBar({
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-filter-bar=""
      className={mergeClasses(
        "flex min-w-0 flex-wrap items-end gap-3 max-tablet:flex-col max-tablet:items-stretch",
        className,
      )}
      {...rest}
    />
  );
}
// The FilterBar: a wrapping row of filter controls, bottom-aligned so labelled and unlabelled ones share a line.
