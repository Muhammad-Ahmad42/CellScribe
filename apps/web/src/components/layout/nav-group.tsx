import { useId, type HTMLAttributes, type ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type NavGroupProps = HTMLAttributes<HTMLDivElement> & {
  label?: string;
  children: ReactNode;
};

export function NavGroup({
  label,
  className,
  children,
  ...rest
}: NavGroupProps) {
  const labelId = useId();
  return (
    <div
      role={label ? "group" : undefined}
      aria-labelledby={label ? labelId : undefined}
      className={mergeClasses("flex flex-col gap-rail-items", className)}
      {...rest}
    >
      {label ? (
        <span
          id={labelId}
          className="px-3 pt-4 pb-nav-group-end text-label text-rail-text"
        >
          {label}
        </span>
      ) : null}
      {children}
    </div>
  );
}
// A group of rail areas (cs-nav-group): items 2 apart, under an optional label that names the group.
