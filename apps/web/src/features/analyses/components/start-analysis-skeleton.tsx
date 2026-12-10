import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const GROUPS = [2, 2, 3, 2] as const;

export function StartAnalysisSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex flex-wrap items-start gap-page-region"
    >
      <Card
        padding="screen"
        className="flex min-w-0 grow-2 basis-detail-main flex-col gap-page-region"
      >
        {GROUPS.map((blocks, group) => (
          <div key={group} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-1/4" />
            {Array.from({ length: blocks }, (_, block) => (
              <Skeleton
                key={block}
                className="h-control w-full rounded-control-sm"
              />
            ))}
          </div>
        ))}
        <Skeleton className="h-control w-1/3 self-end rounded-control-sm" />
      </Card>
      <Card
        padding="side"
        className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
      >
        <Skeleton className="h-4 w-1/2" />
        {Array.from({ length: 8 }, (_, line) => (
          <Skeleton key={line} className="h-3 w-3/4" />
        ))}
      </Card>
    </div>
  );
}
// E2's loading state (E2 §8): the form card's four groups of 40-high blocks and its button, and the side card's lines, busy.
