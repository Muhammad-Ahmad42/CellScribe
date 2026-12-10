import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const LINES = [0, 1, 2, 3, 4] as const;

export function NoteSkeleton({ bare }: { bare?: boolean }) {
  const body = (
    <div aria-busy="true" className="flex flex-col gap-card-loose">
      <Skeleton className="h-3 w-1/3" />
      <div className="flex flex-col gap-2">
        {LINES.map((line) => (
          <Skeleton key={line} className="h-icon-sm w-full" />
        ))}
      </div>
      <Skeleton className="h-skeleton-block w-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-control w-full" />
      <div className="flex gap-2">
        <Skeleton className="h-control grow" />
        <Skeleton className="h-control grow" />
      </div>
    </div>
  );
  if (bare) return body;
  return (
    <Card tone="accent" padding="screen">
      {body}
    </Card>
  );
}
// The Note while it loads (D4 §8): a 12 line, five 14 lines, the 40 banner, two 12 lines, the 40 button and the 40 row.
