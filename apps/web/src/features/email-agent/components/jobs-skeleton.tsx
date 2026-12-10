import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { JobsRowsSkeleton } from "./jobs-rows-skeleton";

export function JobsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-stack-text">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <Card
          padding="none"
          className="min-w-0 grow-2 basis-detail-main overflow-hidden"
        >
          <div className="flex items-center justify-between ps-card-inline pe-4 pt-card-head-start pb-3">
            <Skeleton className="h-8 w-1/4" />
            <Skeleton className="h-control-sm w-1/3" />
          </div>
          <JobsRowsSkeleton />
        </Card>
        <Card
          padding="screen"
          className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
        >
          <Skeleton className="h-6 w-2/3" />
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-table-row-compact w-full" />
          ))}
        </Card>
      </div>
    </div>
  );
}
// F4 while its code loads (F4 §8): the header's lines, the frame with its toolbar and eight rows, and the side card's three rows as blocks.
