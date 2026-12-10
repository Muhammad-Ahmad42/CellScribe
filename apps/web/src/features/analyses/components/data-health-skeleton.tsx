import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { RunHeaderSkeleton } from "./run-header-skeleton";

const FIGURES = [0, 1, 2, 3, 4, 5] as const;
const ROWS = [0, 1, 2, 3] as const;

export function DataHealthSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <RunHeaderSkeleton />
      <Card padding="side" className="flex items-center gap-6">
        <Skeleton className="size-health-ring shrink-0 rounded-full" />
        <div className="grid flex-1 grid-cols-3 gap-x-6 gap-y-3">
          {FIGURES.map((figure) => (
            <div key={figure} className="flex flex-col gap-stack-text">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </Card>
      {[0, 1].map((frame) => (
        <Card key={frame} padding="screen" className="flex flex-col gap-3">
          <Skeleton className="h-3 w-1/6" />
          {ROWS.map((row) => (
            <Skeleton key={row} className="h-3 w-full" />
          ))}
        </Card>
      ))}
    </div>
  );
}
// E4 while the load first reads (E4 §8): the header's lines, a 72 ring with six figure blocks, and the rows of both tables.
