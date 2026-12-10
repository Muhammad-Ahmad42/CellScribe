import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { SentRepliesSkeleton } from "./sent-replies-skeleton";

export function SentRepliesPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-stack-text">
        <Skeleton className="h-6 w-1/4 max-tablet:w-2/3" />
        <Skeleton className="h-3 w-1/2 max-tablet:w-full" />
      </div>
      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between ps-card-inline pe-4 pt-card-head-start pb-3">
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-control-sm w-1/3" />
        </div>
        <SentRepliesSkeleton />
      </Card>
    </div>
  );
}
// F6 while its code loads (F6 §8): the header's lines, and the frame with its toolbar and eight rows as blocks.
