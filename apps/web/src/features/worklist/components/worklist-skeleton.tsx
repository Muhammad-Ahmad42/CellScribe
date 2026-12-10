import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function WorklistSkeleton() {
  return (
    <div aria-busy="true">
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center gap-4 border-b border-border px-3"
        >
          <Skeleton className="size-check-box" />
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="h-3 w-1/6 max-tablet:hidden" />
          <Skeleton className="h-6 w-1/6 max-tablet:hidden" />
          <Skeleton className="h-pill w-1/6 rounded-full" />
        </div>
      ))}
      <div className="flex h-table-row items-center px-card-inline">
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}
// D2 loading (D2 §8): eight rows in the row's layout, a box, bars, a trend block and a pill, then the footer's count.
