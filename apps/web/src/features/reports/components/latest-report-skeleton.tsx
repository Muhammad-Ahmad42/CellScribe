import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function LatestReportSkeleton() {
  return (
    <Card
      padding="screen"
      aria-busy="true"
      className="flex min-h-summary-card-min flex-col gap-card-tight"
    >
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="size-icon-tile" />
      <Skeleton className="mt-auto h-8 w-1/2" />
    </Card>
  );
}
// D1's report card while its code arrives (D1 §8): its head, the tile and the buttons' row as blocks.
