import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { EpisodeCellsSkeleton } from "./episode-cells-skeleton";
import { TrendSkeleton } from "./trend-skeleton";

const SIDE_LINES = ["first", "second", "third", "fourth"];

export function EpisodeSkeleton() {
  return (
    <>
      <div aria-busy="true" className="flex flex-col gap-2">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <div aria-busy="true" className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <Card padding="screen" className="flex flex-col gap-card-loose">
            <Skeleton className="h-4 w-1/4" />
            <TrendSkeleton />
          </Card>
          <Card padding="none" className="flex flex-col gap-3 pt-card-block">
            <Skeleton className="mx-card-inline h-4 w-1/4" />
            <EpisodeCellsSkeleton />
          </Card>
        </div>
        <div className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide">
          {["facts", "cause"].map((card) => (
            <Card key={card} padding="screen" className="flex flex-col gap-3">
              {SIDE_LINES.map((line) => (
                <Skeleton key={line} className="h-4 w-3/4" />
              ))}
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
// D3 while it loads (D3 §8): the title and meta, the chart card, six table rows and the side cards' lines, in the page's own layout.
