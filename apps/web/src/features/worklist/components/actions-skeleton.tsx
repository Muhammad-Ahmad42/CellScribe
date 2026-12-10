import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2] as const;

export function ActionsSkeleton() {
  return (
    <Card padding="screen" aria-busy="true" className="flex flex-col gap-3">
      {ROWS.map((row) => (
        <div key={row} className="flex items-start gap-2">
          <Skeleton className="size-check-box shrink-0" />
          <div className="flex grow flex-col gap-1">
            <Skeleton className="h-pill-sm w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </Card>
  );
}
// D4's suggested actions while it loads (D4 §8): three checkbox rows, busy for assistive technology.
