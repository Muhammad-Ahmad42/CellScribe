import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = [0, 1, 2];

export function ComplaintsSkeleton() {
  return (
    <>
      {CARDS.map((key) => (
        <Card
          key={key}
          padding="compact"
          aria-busy="true"
          className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
        >
          <Skeleton className="size-icon-tile rounded-md" />
          <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
            <div className="flex h-icon-lg items-center">
              <Skeleton className="h-3 w-1/4" />
            </div>
            <div className="flex h-6 items-center">
              <Skeleton className="h-icon-lg w-3/4" />
            </div>
            <div className="flex h-4 items-center">
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          <Skeleton className="h-skeleton-block grow-0 basis-approval-why max-tablet:grow max-tablet:basis-full" />
          <Skeleton className="ms-auto h-control-sm w-12 max-tablet:ms-0 max-tablet:w-full" />
        </Card>
      ))}
    </>
  );
}
// The list while it loads (F8 §8): three cards as high as drawn, each a tile, three lines, a verdict block and a button.
