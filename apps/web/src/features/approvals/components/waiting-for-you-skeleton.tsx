import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { WaitingForYouRowsSkeleton } from "./waiting-for-you-rows-skeleton";

export function WaitingForYouSkeleton({ label }: { label: string }) {
  return (
    <Card
      tone="tint"
      edge="primary"
      padding="screen"
      aria-busy="true"
      className="flex min-h-summary-card-min flex-col gap-card-tight"
    >
      <VisuallyHidden>{label}</VisuallyHidden>
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="size-6" />
      </div>
      <WaitingForYouRowsSkeleton />
      <Skeleton className="mt-auto h-4 w-1/3" />
    </Card>
  );
}
// D1's Waiting for you card while its code arrives (D1 §8): the card's own ground and height, its head, three rows and foot as blocks.
