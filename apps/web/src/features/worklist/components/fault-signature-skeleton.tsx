import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["a", "b", "c", "d", "e", "f"];

export function FaultSignatureSkeleton() {
  return (
    <Card padding="none" aria-busy="true" className="overflow-hidden">
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center border-b border-border px-card-compact-inline last:border-b-0"
        >
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </Card>
  );
}
// D7's table while it first loads (D7 §8): six 48-high rows in a card, busy for assistive technology.
