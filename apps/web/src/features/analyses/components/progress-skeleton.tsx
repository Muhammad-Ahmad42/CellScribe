import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { RunHeaderSkeleton } from "./run-header-skeleton";

const STEPS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const ROWS = [0, 1, 2, 3, 4] as const;

export function ProgressSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <RunHeaderSkeleton />
      <div className="flex flex-wrap items-start gap-4">
        <Card
          padding="screen"
          className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3"
        >
          <Skeleton className="h-3 w-1/6" />
          {STEPS.map((step) => (
            <div key={step} className="flex items-center gap-timeline-step">
              <Skeleton className="size-timeline-dot rounded-full" />
              <div className="flex w-full flex-col gap-stack-text">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </Card>
        <Card
          padding="side"
          className="flex min-w-0 grow basis-detail-side flex-col gap-3 wide:max-w-detail-side-wide"
        >
          <Skeleton className="h-3 w-1/3" />
          {ROWS.map((row) => (
            <Skeleton key={row} className="h-3 w-full" />
          ))}
        </Card>
      </div>
    </div>
  );
}
// E5 while the run first loads (E5 §8): the header's lines, eight steps as a circle and two lines, and the side card's rows.
