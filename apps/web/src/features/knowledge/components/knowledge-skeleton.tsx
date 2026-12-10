import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4] as const;

export function KnowledgeSkeleton() {
  return (
    <div aria-busy="true">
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
// Five table-high rows while D12's documents first load (D12 §8), in the table's place.
