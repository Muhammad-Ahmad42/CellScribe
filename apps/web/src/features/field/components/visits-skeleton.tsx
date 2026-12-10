import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3] as const;
const CARDS = [0, 1] as const;

export function VisitsSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      {CARDS.map((card) => (
        <Card key={card} padding="none" className="overflow-hidden">
          <div className="flex items-center gap-3 px-card-inline py-3">
            <Skeleton className="size-avatar rounded-full" />
            <Skeleton className="h-4 w-1/4" />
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
      ))}
    </div>
  );
}
// K13 while its visits first load (K13 §8): two cards of four 48-high rows in skeleton, in the list column's place.
