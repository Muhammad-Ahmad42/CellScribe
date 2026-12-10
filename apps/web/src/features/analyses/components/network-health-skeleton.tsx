import { Skeleton } from "@/components/ui/skeleton";

const BARS = ["a", "b", "c", "d", "e", "f"];

export function NetworkHealthSkeleton() {
  return (
    <div className="flex flex-col gap-1">
      {BARS.map((bar) => (
        <Skeleton key={bar} className="h-heatmap-cell" />
      ))}
    </div>
  );
}
// The heatmap while it loads (D1 §8): six 18-high bars.
