import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["one", "two", "three", "four", "five", "six"];
const BUTTONS = ["open", "skip"];

export function SetupCardsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {CARDS.map((card) => (
        <Card
          key={card}
          padding="compact"
          className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
        >
          <Skeleton className="size-icon-tile rounded-md" />
          <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
            <div className="flex h-4 items-center">
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-6 w-3/5" />
            <div className="flex h-icon-lg items-center">
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
          <div className="flex shrink grow-0 basis-approval-why flex-col gap-stack-text max-tablet:grow max-tablet:basis-full">
            <div className="flex h-4 items-center">
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-pill w-2/5 rounded-full" />
          </div>
          <div className="ms-auto flex gap-2 max-tablet:ms-0 max-tablet:basis-full laptop:max-desktop:basis-1/4 laptop:max-desktop:justify-end wide:min-w-approval-actions-wide wide:justify-end">
            {BUTTONS.map((button) => (
              <Skeleton
                key={button}
                className="h-control-sm w-12 max-tablet:grow"
              />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
// The six step cards while the setup loads (B5 §8): a tile of 40, lines of 12, 24 and 12, the pill's block and two buttons.
