import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["a", "b", "c"];
const ROWS = ["a", "b", "c", "d", "e"];

export function TeamWorkloadSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="grid grid-fit-kpi-grid gap-4">
        {CARDS.map((key) => (
          <Card
            key={key}
            padding="screen"
            className="flex flex-col gap-stack-tight"
          >
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </Card>
        ))}
      </div>
      <Card padding="none" className="flex flex-col overflow-clip">
        {ROWS.map((key) => (
          <div
            key={key}
            className="flex h-table-row items-center border-b border-border px-card-inline last:border-b-0"
          >
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </Card>
    </div>
  );
}
// H2's cards and People table while loading: three 12, 32 and 12 high blocks, and five rows 48 high (H2 §8).
