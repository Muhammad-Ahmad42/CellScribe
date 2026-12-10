import type { HTMLAttributes, ReactNode } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type CardHeadProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: ReactNode;
  level?: 2 | 3;
  children?: ReactNode;
};

export function CardHead({
  title,
  level = 2,
  className,
  children,
  ...rest
}: CardHeadProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div
      className={mergeClasses(
        "flex items-center justify-between gap-2",
        className,
      )}
      {...rest}
    >
      <Heading className="text-card-heading">{title}</Heading>
      {children}
    </div>
  );
}
// A card's head (cs-card-head, cs-card-title): the title at the start, any actions at the end.
