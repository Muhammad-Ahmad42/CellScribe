import { tokens } from "@cellscribe/tokens";

import { Skeleton } from "@/components/ui/skeleton";

const [, HEIGHT] = tokens.trend.viewBox;

export function OperationsChartSkeleton() {
  return (
    <span className="relative block">
      <svg aria-hidden="true" height={HEIGHT} className="block w-full" />
      <Skeleton className="absolute inset-0" />
    </span>
  );
}
// H3's data-health chart block while it loads (H3 §8): the chart's own token height at the card's width.
