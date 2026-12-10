import { tokens } from "@cellscribe/tokens";

import { ChartLegend } from "@/components/data-viz/chart-legend";
import {
  legendItems,
  type TrendLegend,
} from "@/components/data-viz/trend-legend-items";
import { Skeleton } from "@/components/ui/skeleton";

import { ShapeSkeleton } from "./shape-skeleton";

const [WIDTH, HEIGHT] = tokens.trend.viewBox;

export function TrendSkeleton({ legend }: { legend?: TrendLegend }) {
  return (
    <div aria-busy="true" className="flex min-w-0 flex-col gap-card-loose">
      <ShapeSkeleton
        fluid
        size={[WIDTH, HEIGHT]}
        className="max-tablet:hidden wide:hidden"
      />
      <ShapeSkeleton size={[0, HEIGHT]} className="tablet:max-wide:hidden" />
      {legend ? (
        <ChartLegend
          aria-hidden="true"
          className="invisible gap-x-trend-legend"
          items={legendItems(legend)}
        />
      ) : (
        <div className="flex gap-x-trend-legend gap-y-wrap-row max-tablet:flex-col">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/4" />
        </div>
      )}
    </div>
  );
}
// D4's trend while its series or its code loads (D4 §8): the plot's shape over its legend's own height, busy for assistive technology.
