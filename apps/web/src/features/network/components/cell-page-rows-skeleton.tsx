import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["a", "b", "c", "d", "e", "f"];

export function CellPageRowsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col">
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center gap-4 border-b border-border px-card-inline last:border-b-0"
        >
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-3 w-1/5" />
          <Skeleton className="h-3 w-1/6" />
        </div>
      ))}
    </div>
  );
}
// D5's rows while a list loads (D5 §8): six 48-high rows of 12-high lines, busy for assistive technology.
