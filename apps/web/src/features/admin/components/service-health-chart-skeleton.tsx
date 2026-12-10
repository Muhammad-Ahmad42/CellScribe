import { tokens } from "@cellscribe/tokens";

import { Skeleton } from "@/components/ui/skeleton";

const [, HEIGHT] = tokens.trend.viewBox;

export function ServiceHealthChartSkeleton() {
  return (
    <span className="relative block">
      <svg aria-hidden="true" height={HEIGHT} className="block w-full" />
      <Skeleton className="absolute inset-0" />
    </span>
  );
}
// The data-health chart's block while it loads (J21 §8): the chart's own token height at the card's width.
