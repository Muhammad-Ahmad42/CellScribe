import type { HTMLAttributes } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { mergeClasses } from "@/lib/styling/variants";

type LoadingStateProps = HTMLAttributes<HTMLDivElement> & {
  label: string;
  heading?: string;
};

export function LoadingState({
  label,
  heading,
  className,
  ...rest
}: LoadingStateProps) {
  return (
    <Card
      aria-busy="true"
      aria-label={label}
      role="status"
      padding="screen"
      className={mergeClasses("flex flex-col gap-3", className)}
      {...rest}
    >
      <VisuallyHidden>{label}</VisuallyHidden>
      {heading ? (
        <span className="text-label tracking-label text-text-muted">
          {heading}
        </span>
      ) : null}
      <Skeleton className="h-3 w-3/5" />
      <Skeleton className="h-6 w-9/25" />
      <Skeleton className="h-skeleton-block w-full rounded-control-sm" />
      <Skeleton className="h-3 w-4/5" />
    </Card>
  );
}
// The LoadingState: skeleton blocks in a card's layout, marked busy, with its label inside the status region for screen readers.
