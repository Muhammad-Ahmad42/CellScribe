import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = Array.from({ length: 4 }, (_, index) => index);

export function LicenceCardSkeleton({ side }: { side?: boolean }) {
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
      {ROWS.map((row) => (
        <Skeleton key={row} className="h-4 w-full" />
      ))}
    </Card>
  );
}
// One J19 card in skeleton (J19 §8): a title bar and some rows, as wide as the card it stands for.
