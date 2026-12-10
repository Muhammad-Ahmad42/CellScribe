import { tokens } from "@cellscribe/tokens";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { ShapeSkeleton } from "./shape-skeleton";

const CARDS = [0, 1] as const;

export function EpisodesSkeleton() {
  return (
    <div aria-busy="true" className="grid grid-fit-episode-grid gap-4">
      {CARDS.map((card) => (
        <Card key={card} padding="screen" className="flex flex-col gap-3">
          <Skeleton className="h-pill-sm w-1/2" />
          <div className="flex flex-wrap items-center gap-4">
            <ShapeSkeleton size={tokens.spark.episode} />
            <div className="flex grow flex-col gap-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
          <div className="border-t border-border pt-3">
            <Skeleton className="h-pill-sm w-2/3" />
          </div>
        </Card>
      ))}
    </div>
  );
}
// E6's episodes while they load (E6 §8): two cards with a 20 head, the 200 × 56 block beside three 12 lines, and a 20 footer.
