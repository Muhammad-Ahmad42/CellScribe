import { type ReactNode, useId } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { SummaryCard } from "./summary-card";

type LoadCardSkeletonProps = { title: ReactNode };

export function LoadCardSkeleton({ title }: LoadCardSkeletonProps) {
  const titleId = useId();
  return (
    <SummaryCard titleId={titleId} title={title} aria-busy="true">
      <div className="flex items-center gap-4">
        <Skeleton className="size-health-ring rounded-full" />
        <div className="flex grow flex-col gap-2">
          <Skeleton className="h-3 w-3/5" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
      <Skeleton className="mt-auto h-6 w-1/2" />
    </SummaryCard>
  );
}
// D1's load card while its code or data arrives (D1 §8): its head, the ring as a 72 circle, three lines and the links' row as blocks.
