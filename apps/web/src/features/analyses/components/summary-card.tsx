import type { HTMLAttributes, ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { mergeClasses } from "@/lib/styling/variants";

type SummaryCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  titleId: string;
  title: ReactNode;
  end?: ReactNode;
  children: ReactNode;
};

export function SummaryCard({
  titleId,
  title,
  end,
  className,
  children,
  ...rest
}: SummaryCardProps) {
  return (
    <Card asChild padding="screen">
      <section
        aria-labelledby={titleId}
        className={mergeClasses(
          "flex min-h-summary-card-min flex-col gap-card-loose",
          className,
        )}
        {...rest}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-card-heading">
            {title}
          </h2>
          {end}
        </div>
        {children}
      </section>
    </Card>
  );
}
// A card of D1's summary row (D1 §4.1): a section named by its h2, the head's end part, and the card's own body below.
