import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { mergeClasses } from "@/lib/styling/variants";

type CardSkeletonProps = { className?: string };

export function CardSkeleton({ className }: CardSkeletonProps) {
  return (
    <Card
      padding="compact"
      aria-busy="true"
      className={mergeClasses("flex flex-col gap-2", className)}
    >
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-3 w-1/3" />
    </Card>
  );
}
// A card's shape while its code or data arrives (D1 §8, E6 §8): the 12, 24 and 12-high blocks on the card's own ground.
