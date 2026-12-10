import { Skeleton } from "@/components/ui/skeleton";

import { VisitsSkeleton } from "./visits-skeleton";

export function VisitsPageSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-3 w-full" />
        </div>
        <Skeleton className="h-control w-1/5 max-tablet:w-full" />
      </div>
      <VisitsSkeleton label={label} />
    </div>
  );
}
// K13 while its code loads (K13 §8): the header's lines and button, and the two cards of rows as blocks.
