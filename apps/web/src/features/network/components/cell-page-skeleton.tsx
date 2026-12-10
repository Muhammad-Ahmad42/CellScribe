import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { CellPageChartSkeleton } from "./cell-page-chart-skeleton";

export function CellPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-1/6" />
        <Skeleton className="h-6 w-1/4" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-pill w-1/12 rounded-full" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-control w-full" />
      <div className="flex flex-wrap items-start gap-4">
        <Card
          padding="screen"
          className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4"
        >
          <Skeleton className="h-6 w-1/3" />
          <CellPageChartSkeleton />
        </Card>
        <Card
          padding="side"
          className="flex min-w-0 grow basis-detail-side flex-col gap-3 wide:max-w-detail-side-wide"
        >
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-table-row w-full" />
          <Skeleton className="h-table-row w-full" />
        </Card>
      </div>
    </div>
  );
}
// D5 while the cell loads (D5 §8): the header lines, the tab strip and a panel's cards in their layout, busy for assistive technology.
