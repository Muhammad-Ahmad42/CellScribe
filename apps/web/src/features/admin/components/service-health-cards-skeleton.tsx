import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { ServiceHealthChartSkeleton } from "./service-health-chart-skeleton";

const CARDS = ["mailbox", "report", "queue", "spend"] as const;

export function ServiceHealthCardsSkeleton() {
  return (
    <>
      <div className="grid grid-fit-summary-grid gap-4">
        {CARDS.map((key) => (
          <Card
            key={key}
            padding="screen"
            className="flex flex-col gap-card-tight"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-pill w-12" />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-3/5" />
          </Card>
        ))}
      </div>
      <Card padding="screen" className="flex flex-col gap-3">
        <Skeleton className="h-4 w-1/4" />
        <ServiceHealthChartSkeleton />
      </Card>
    </>
  );
}
// J21's health cards while they load (J21 §8): four cards with a title, a pill and three lines, and the chart's block.
