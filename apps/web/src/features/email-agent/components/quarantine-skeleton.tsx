import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["first", "second", "third"];

export function HeldCardsSkeleton() {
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
            <Skeleton className="h-pill w-12 rounded-full" />
            <Skeleton className="h-icon-lg w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-skeleton-block grow-0 basis-approval-why max-tablet:grow max-tablet:basis-full" />
          <Skeleton className="h-control-sm w-12 max-tablet:w-full" />
        </Card>
      ))}
    </>
  );
}
// F7's list while it loads (F7 §8): three cards, each a tile, a pill, lines of 20 and 12, a block and a button, aria-busy.
