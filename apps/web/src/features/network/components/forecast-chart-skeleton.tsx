import { tokens } from "@cellscribe/tokens";

import { Skeleton } from "@/components/ui/skeleton";

const [, HEIGHT] = tokens.trend.viewBox;

export function ForecastChartSkeleton() {
  return (
    <span aria-busy="true" className="relative block w-full">
      <svg aria-hidden="true" height={HEIGHT} className="block w-full" />
      <Skeleton className="absolute inset-0" />
    </span>
  );
}
// The trend chart's place while its data or code loads (D8 §8): a pulsing block the chart's own height, as wide as the card.
