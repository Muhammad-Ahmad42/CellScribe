import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["sent", "waiting", "quarantined", "failed"];

export function OutcomesSkeleton() {
  return (
    <div className="grid grid-fit-kpi-grid gap-4" aria-busy="true">
      {CARDS.map((key) => (
        <Card key={key} padding="compact" className="flex flex-col gap-2">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-3 w-2/3" />
        </Card>
      ))}
    </div>
  );
}
// The outcome cards while they load (F1 §8): four card shapes of 12, 32 and 12-high blocks in the same grid.
