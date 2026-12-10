import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { ReportsSkeleton } from "./reports-skeleton";

export function ReportsPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-3 w-full" />
        </div>
        <Skeleton className="h-control w-1/5 max-tablet:w-full" />
      </div>
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between ps-card-inline pe-4 pt-card-head-start pb-3">
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-control-sm w-1/3" />
        </div>
        <ReportsSkeleton />
      </Card>
    </div>
  );
}
// G1 while its code loads (G1 §8): the header's lines and button, and the frame with its toolbar and eight rows as blocks.
