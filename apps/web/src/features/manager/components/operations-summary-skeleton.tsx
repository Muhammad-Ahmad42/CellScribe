import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["a", "b", "c", "d"];

export function OperationsSummarySkeleton() {
  return (
    <ul aria-busy="true" className="grid grid-fit-kpi-grid gap-4">
      {CARDS.map((key) => (
        <Card
          key={key}
          asChild
          padding="screen"
          className="flex flex-col gap-stack-tight"
        >
          <li>
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </li>
        </Card>
      ))}
    </ul>
  );
}
// H3's four stat cards while loading: a 12, 32 and 12 high block each (H3 §8).
