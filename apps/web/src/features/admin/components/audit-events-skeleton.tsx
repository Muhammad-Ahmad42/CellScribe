import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = Array.from({ length: 8 }, (_, index) => index);

export function AuditEventsSkeleton({ framed = true }: { framed?: boolean }) {
  const rows = (
    <div className="flex flex-col px-card-inline pb-card-block">
      {ROWS.map((row) => (
        <span
          key={row}
          className="flex h-table-row items-center gap-4 border-t border-border first:border-t-0"
        >
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="ms-auto h-3 w-1/12" />
        </span>
      ))}
    </div>
  );
  if (!framed) return rows;
  return (
    <Card padding="none" aria-busy="true" className="pt-card-block">
      {rows}
    </Card>
  );
}
// Eight skeleton rows in the shape of J14's columns while the events load (J14 §8), in the frame or inside it.
