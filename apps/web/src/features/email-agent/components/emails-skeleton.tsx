import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function EmailsSkeleton() {
  return (
    <div aria-busy="true">
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row-compact items-center border-t border-border px-card-inline"
        >
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}
// Ten 32-high rows while F2's emails first load (F2 §8), in the columns' place under the toolbar, which keeps working.
