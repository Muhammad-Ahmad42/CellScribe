import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type AccessSkeletonProps = { label: string };

export function AccessSkeleton({ label }: AccessSkeletonProps) {
  return (
    <div className="flex w-full justify-center pt-8">
      <Card
        role="status"
        aria-busy="true"
        aria-label={label}
        className="flex w-full max-w-sign-in-card flex-col items-center gap-sign-in-card-gap p-8"
      >
        <VisuallyHidden>{label}</VisuallyHidden>
        <Skeleton className="size-icon-tile rounded-full" />
        <Skeleton className="h-6 w-3/5" />
        <div className="flex w-full flex-col items-center gap-2">
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
        <Skeleton className="h-control w-full rounded-md" />
      </Card>
    </div>
  );
}
// The loading form of A8 and A9 (A8 §8): a circle, a title, two lines and a button in the card's layout, marked busy.
