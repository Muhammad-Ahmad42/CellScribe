import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = Array.from({ length: 5 }, (_, index) => index);

type PlansCardSkeletonProps = { title: string; rows: number };

export function PlansCardSkeleton({ title, rows }: PlansCardSkeletonProps) {
  return (
    <Card padding="screen" className="flex flex-col gap-card-tight">
      <CardHead title={title} />
      {ROWS.slice(0, rows).map((row) => (
        <Skeleton key={row} className="h-table-row w-full" />
      ))}
    </Card>
  );
}
// One J18 card in skeleton (J18 §8): its real title and rows of the height of the rows it stands for.
