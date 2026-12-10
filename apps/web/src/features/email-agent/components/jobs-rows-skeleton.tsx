import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function JobsRowsSkeleton() {
  return (
    <div aria-busy="true">
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center gap-4 border-t border-border px-card-inline"
        >
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-3 w-1/5" />
          <Skeleton className="h-pill w-1/12" />
          <Skeleton className="h-3 w-1/12" />
          <Skeleton className="h-3 w-1/6" />
        </div>
      ))}
    </div>
  );
}
// Eight 48-high rows while F4's jobs first load (F4 §8), in the columns' shape under the toolbar.
