import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { HeatmapSkeleton } from "./heatmap-skeleton";

export function NetworkHealthSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <Skeleton className="h-control w-1/2" />
      <Card padding="compact" className="pt-card-head-start pb-4">
        <HeatmapSkeleton />
      </Card>
    </div>
  );
}
// D6 in its chunk's skeleton (D6 §8): the title and its line, the controls and the heatmap card, in the page's own layout.
