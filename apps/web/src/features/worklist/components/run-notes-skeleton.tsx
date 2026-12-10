import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5] as const;

export function RunNotesSkeleton({ className }: { className?: string }) {
  return (
    <Card padding="none" aria-busy="true" className={className}>
      <div className="flex flex-col gap-2 px-card-inline pt-card-head-start pb-4">
        <Skeleton className="h-6 w-1/3" />
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-table-row-compact w-full" />
        ))}
      </div>
    </Card>
  );
}
// E6's notes card before its code arrives (E6 §8): the head and six rows, busy for assistive technology.
