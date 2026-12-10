import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["a", "b", "c", "d", "e"];

type EnergySkeletonProps = { label: string; heading?: boolean };

export function EnergySkeleton({ label, heading }: EnergySkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label={label}
      role="group"
      className="flex flex-col gap-page-region"
    >
      {heading ? (
        <div className="flex flex-col gap-stack-text">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : null}
      <div className="flex flex-wrap items-start gap-page-region">
        <Card className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3">
          {ROWS.map((row) => (
            <Skeleton key={row} className="h-8 w-full" />
          ))}
        </Card>
        <Card className="flex grow basis-detail-side flex-col gap-3">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </Card>
      </div>
    </div>
  );
}
// D13's loading shape (D13 §8): five table rows and the review card in skeleton, with the header lines while the code loads.
