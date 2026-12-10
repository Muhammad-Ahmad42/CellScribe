import { Skeleton } from "@/components/ui/skeleton";

export function SkeletonField() {
  return (
    <div className="flex flex-col gap-field">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-control-touch w-full rounded-sm" />
    </div>
  );
}
// One field block of the loading form (A2 §4): a label bar over a touch-height input block.
