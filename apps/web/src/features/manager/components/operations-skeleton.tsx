import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { OperationsChartSkeleton } from "./operations-chart-skeleton";
import { OperationsSummarySkeleton } from "./operations-summary-skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6] as const;
const SIDE = ["a", "b"] as const;

export function OperationsBodySkeleton() {
  return (
    <>
      <OperationsSummarySkeleton />
      <div aria-busy="true" className="flex flex-wrap items-stretch gap-4">
        <Card
          padding="none"
          className="min-w-0 grow-2 basis-split-main overflow-hidden"
        >
          <div className="flex items-center justify-between ps-card-inline pe-4 pt-card-head-start pb-3">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-control-sm w-1/6" />
          </div>
          {ROWS.map((row) => (
            <div
              key={row}
              className="flex h-table-row items-center border-t border-border px-card-inline"
            >
              <Skeleton className="h-3 w-full" />
            </div>
          ))}
        </Card>
        <div className="flex min-w-0 grow basis-split-side flex-col gap-4">
          {SIDE.map((key) => (
            <Card
              key={key}
              padding="screen"
              className="flex flex-col gap-card-tight"
            >
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
            </Card>
          ))}
        </div>
      </div>
      <Card aria-busy="true">
        <OperationsChartSkeleton />
      </Card>
    </>
  );
}
// H3's page body while it loads: stat cards, seven 48-high rows beside the side cards, and a chart block (H3 §8).
