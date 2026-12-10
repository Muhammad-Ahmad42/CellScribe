import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { ForecastSkeleton } from "./forecast-skeleton";
import { ForecastTrendSkeleton } from "./forecast-trend-skeleton";

export function ForecastsPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <Card
          padding="none"
          className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3 overflow-hidden pt-card-head-start"
        >
          <Skeleton className="mx-card-inline h-6 w-1/3" />
          <ForecastSkeleton />
        </Card>
        <ForecastTrendSkeleton className="grow basis-detail-side max-tablet:hidden" />
      </div>
    </div>
  );
}
// D8 while its code loads (D8 §8): the header lines, the table's toolbar and eight rows, and the trend card, in the page's own layout.
