import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5] as const;
const SQUARES = Array.from({ length: 14 }, (_, index) => index);

export function HeatmapSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" data-heatmap-skeleton>
      <div className="flex flex-col gap-heatmap">
        {ROWS.map((row) => (
          <div key={row} className="flex items-center gap-heatmap">
            <Skeleton className="h-3 w-heatmap-label shrink-0" />
            <div className="grid grow grid-cols-14 gap-heatmap">
              {SQUARES.map((square) => (
                <Skeleton
                  key={square}
                  className="h-heatmap-cell rounded-heatmap-cell"
                />
              ))}
            </div>
          </div>
        ))}
        <div className="mt-heatmap-axis flex gap-heatmap">
          <span className="w-heatmap-label shrink-0" />
          <Skeleton className="h-3 w-12" />
          <Skeleton className="ms-auto h-3 w-12" />
        </div>
      </div>
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}
// Six rows of 14 squares and their labels, the axis and the legend in skeleton while the heatmap first loads (D6 §8).
