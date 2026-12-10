import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = Array.from({ length: 4 }, (_, index) => index);

type DeploymentCardSkeletonProps = { rows: number; side?: boolean };

export function DeploymentCardSkeleton({
  rows,
  side,
}: DeploymentCardSkeletonProps) {
  return (
    <Card
      padding="screen"
      className={
        side
          ? "flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
          : "flex flex-col gap-card-tight"
      }
    >
      <Skeleton className="h-4 w-1/3" />
      {ROWS.slice(0, rows).map((row) => (
        <Skeleton key={row} className="h-4 w-full" />
      ))}
    </Card>
  );
}
// One J17 card in skeleton (J17 §8): a title bar and some rows, as wide as the card it stands for.
