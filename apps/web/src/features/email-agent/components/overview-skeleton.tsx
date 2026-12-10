import { Skeleton } from "@/components/ui/skeleton";

import { ByTypeSkeleton } from "./by-type-skeleton";
import { OutcomesSkeleton } from "./outcomes-skeleton";

export function OverviewSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-stack-text">
        <Skeleton className="h-6 w-1/4 max-tablet:w-2/3" />
        <Skeleton className="h-3 w-1/2 max-tablet:w-full" />
      </div>
      <OutcomesSkeleton />
      <ByTypeSkeleton />
    </div>
  );
}
// F1 while its code loads (F1 §8): the header's lines, the four outcome cards and the table's frame as blocks.
