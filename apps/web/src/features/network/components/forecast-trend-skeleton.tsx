import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { mergeClasses } from "@/lib/styling/variants";

import { ForecastChartSkeleton } from "./forecast-chart-skeleton";

const LINES = [0, 1, 2, 3] as const;

export function ForecastTrendSkeleton({ className }: { className?: string }) {
  return (
    <Card
      padding="screen"
      aria-busy="true"
      className={mergeClasses("flex flex-col gap-card-loose", className)}
    >
      <Skeleton className="h-6 w-1/2" />
      <ForecastChartSkeleton />
      {LINES.map((line) => (
        <Skeleton key={line} className="h-4 w-2/3" />
      ))}
    </Card>
  );
}
// The trend card while D8 first loads (D8 §8): a 24 line, a block the chart's height and four 16 lines.
