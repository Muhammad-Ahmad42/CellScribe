import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { TrendSkeleton } from "./trend-skeleton";

const SIDES = ["for", "against"] as const;
const THREE = [0, 1, 2] as const;

const CARD = "flex flex-col gap-3";

export function IssueCardsSkeleton() {
  const frame = { padding: "screen", "aria-busy": true } as const;
  return (
    <>
      <Card {...frame} className="flex flex-col gap-card-loose">
        <Skeleton className="h-skeleton-block w-1/3" />
        <TrendSkeleton />
      </Card>
      <Card {...frame} className="grid grid-fit-figure-grid gap-4">
        {THREE.map((stack) => (
          <div key={stack} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </Card>
      <Card {...frame} className={CARD}>
        {THREE.map((cause) => (
          <Skeleton key={cause} className="h-12 w-full" />
        ))}
      </Card>
      <Card
        {...frame}
        className="grid grid-fit-evidence-grid gap-x-evidence gap-y-2"
      >
        {SIDES.map((side) => (
          <div key={side} className={CARD}>
            {THREE.map((pair) => (
              <div key={pair} className="flex flex-col gap-1">
                <Skeleton className="h-pill-sm w-full" />
                <Skeleton className="h-source-link w-1/2" />
              </div>
            ))}
          </div>
        ))}
      </Card>
      <Card {...frame} className={CARD}>
        {THREE.map((condition) => (
          <Skeleton key={condition} className="h-table-row-compact w-full" />
        ))}
      </Card>
    </>
  );
}
// D4's main column while it loads (D4 §8): the trend, three figure stacks, three causes, two evidence columns and three conditions.
