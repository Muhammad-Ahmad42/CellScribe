import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = [
  { key: "first", label: "h-icon-lg" },
  { key: "second", label: "h-4" },
  { key: "third", label: "h-4" },
];
const BUTTONS = ["review", "approve", "reject"];

export function WaitingCardsSkeleton() {
  return (
    <>
      {CARDS.map(({ key, label }) => (
        <Card
          key={key}
          padding="compact"
          aria-busy="true"
          className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
        >
          <Skeleton className="size-icon-tile rounded-md" />
          <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
            <div className={`flex items-center ${label}`}>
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
          <div className="ms-auto flex gap-2 max-tablet:ms-0 max-tablet:basis-full">
            {BUTTONS.map((button) => (
              <Skeleton
                key={button}
                className="h-control-sm w-12 max-tablet:grow"
              />
            ))}
          </div>
        </Card>
      ))}
    </>
  );
}
// Waiting for you while it loads (E7 §8): three cards as high as drawn, each a tile, lines of 12, 20 and 12, a block and three buttons.
