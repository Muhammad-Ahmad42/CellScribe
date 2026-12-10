import { tokens } from "@cellscribe/tokens";

import { Skeleton } from "@/components/ui/skeleton";

const [, HEIGHT] = tokens.trend.viewBox;

export function CellPageChartSkeleton() {
  return (
    <span aria-busy="true" className="relative block w-full">
      <svg aria-hidden="true" height={HEIGHT} className="block w-full" />
      <Skeleton className="absolute inset-0" />
    </span>
  );
}
// D5's chart while its series or its code loads (D5 §8): a block the chart's own height (196), busy for assistive technology.
