import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const CARDS = ["first", "second", "third"];

export function RecipientListSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <VisuallyHidden role="status">{label}</VisuallyHidden>
      {CARDS.map((key) => (
        <Card
          key={key}
          padding="compact"
          className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
        >
          <Skeleton className="size-icon-tile rounded-md" />
          <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
            <div className="flex h-4 items-center">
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
            <Skeleton className="h-control-sm w-12 max-tablet:grow" />
          </div>
        </Card>
      ))}
    </div>
  );
}
// J11's lists while they load (J11 §8), as E7's: three cards, each a 40 tile, lines of 12, 20 and 12, a block and a 32 button.
