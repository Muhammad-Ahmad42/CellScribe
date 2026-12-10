import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DataSourcesItemSkeleton() {
  return (
    <Card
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
  );
}
// One source card in skeleton (J7 §8): a 40 tile, the label, title and line, a pill block and two actions, as E7's cards load.
