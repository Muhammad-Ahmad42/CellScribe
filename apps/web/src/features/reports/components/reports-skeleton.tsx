import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function ReportsSkeleton() {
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
// Eight 48-high rows while G1's reports first load (G1 §8), in the columns' place under the toolbar, which keeps working.
