import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { DataSourcesItemSkeleton } from "./data-sources-item-skeleton";

type SkeletonProps = { label: string };

export function DataSourcesSkeleton({ label }: SkeletonProps) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <VisuallyHidden>{label}</VisuallyHidden>
      <div className="flex flex-col gap-4">
        <DataSourcesItemSkeleton />
        <DataSourcesItemSkeleton />
      </div>
      <Card padding="screen" className="flex flex-col gap-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-skeleton-block" />
      </Card>
    </div>
  );
}
// J7's loading (J7 §8): two item cards and the site section in skeleton, in the page's own layout, marked busy.
