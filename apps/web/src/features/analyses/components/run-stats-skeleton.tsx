import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type RunStatsSkeletonProps = { label?: string };

const CARDS = ["issues", "episodes", "notes", "figures"];

export function RunStatsSkeleton({ label }: RunStatsSkeletonProps) {
  return (
    <ul
      aria-label={label}
      aria-busy="true"
      className="grid grid-fit-kpi-grid gap-4"
    >
      {CARDS.map((key) => (
        <Card asChild key={key} padding="compact">
          <li className="flex flex-col gap-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-3 w-3/4" />
          </li>
        </Card>
      ))}
    </ul>
  );
}
// E6's stat cards while their code or data arrives (E6 §8): four card shapes in the same auto-fit grid.
