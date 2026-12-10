import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const CARDS = [1, 2, 3];

export function SchedulesSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <VisuallyHidden>{label}</VisuallyHidden>
      {CARDS.map((card) => (
        <Card
          key={card}
          padding="compact"
          className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
        >
          <Skeleton className="size-icon-tile rounded-md" />
          <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
            <Skeleton className="h-3 w-1/4" />
            <div className="flex h-6 items-center">
              <Skeleton className="h-icon-lg w-3/4" />
            </div>
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-skeleton-block grow-0 basis-approval-why max-tablet:grow max-tablet:basis-full" />
          <div className="ms-auto flex gap-2 max-tablet:ms-0 max-tablet:basis-full">
            <Skeleton className="h-control-sm w-12 max-tablet:grow" />
            <Skeleton className="h-control-sm w-12 max-tablet:grow" />
          </div>
        </Card>
      ))}
    </div>
  );
}
// J12's loading (J12 §8): three item cards in skeleton, as E7's load: a 40 tile, three lines, the next block and two buttons; marked busy.
