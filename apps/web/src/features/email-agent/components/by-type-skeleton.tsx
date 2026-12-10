import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6] as const;

export function ByTypeSkeleton({ className }: { className?: string }) {
  return (
    <Card padding="none" aria-busy="true" className={className}>
      <div className="flex items-center justify-between ps-card-inline pe-4 pt-card-head-start pb-3">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-control-sm w-1/6" />
      </div>
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center border-t border-border px-card-inline"
        >
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </Card>
  );
}
// Today by type while it loads (F1 §8): the head and seven 48-high rows, busy for assistive technology.
