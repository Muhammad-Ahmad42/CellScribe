import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ACTION = "h-control w-32 max-tablet:w-full";
const ROWS = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function ReportPreviewSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div data-crumbs="" className="flex flex-col gap-2">
        <Skeleton className="h-3 w-1/4" />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-3 w-full" />
          </div>
          <div className="flex flex-wrap gap-2 max-tablet:w-full">
            <Skeleton className={ACTION} />
            <Skeleton className={ACTION} />
          </div>
        </div>
      </div>
      <div className="grid grid-fit-kpi-grid gap-4">
        {ROWS.slice(0, 4).map((key) => (
          <Card key={key} padding="compact" className="flex flex-col gap-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-3 w-3/4" />
          </Card>
        ))}
      </div>
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center gap-3 px-card-inline pt-card-head-start pb-3">
          <Skeleton className="size-icon-tile" />
          <Skeleton className="h-3 w-1/4" />
        </div>
        <div className="flex flex-col gap-2 px-card-inline pb-4">
          {ROWS.map((key) => (
            <Skeleton key={key} className="h-table-row w-full" />
          ))}
        </div>
      </Card>
    </div>
  );
}
// G2 while its code or report loads (G2 §8): the header, four stat cards, the brand head and eight rows, as tall as the page.
