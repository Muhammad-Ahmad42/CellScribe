import { tokens } from "@cellscribe/tokens";

import { Skeleton } from "@/components/ui/skeleton";

const [, HEIGHT] = tokens.trend.viewBox;

export function VerificationChartSkeleton() {
  return (
    <span aria-busy="true" className="relative block w-full">
      <svg aria-hidden="true" height={HEIGHT} className="block w-full" />
      <Skeleton className="absolute inset-0" />
    </span>
  );
}
// D10's chart while its code loads (D10 §8): a block the chart's own height (196), busy for assistive technology.
