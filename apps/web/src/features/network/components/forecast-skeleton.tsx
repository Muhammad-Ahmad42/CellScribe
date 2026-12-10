import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function ForecastSkeleton() {
  return (
    <div aria-busy="true" data-forecast-skeleton>
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center border-t border-border px-card-inline"
        >
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}
// Eight 48-high rows while D8's forecast first loads (D8 §8), under the toolbar, which keeps working.
