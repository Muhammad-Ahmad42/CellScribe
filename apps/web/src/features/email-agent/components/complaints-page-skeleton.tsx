import { Skeleton } from "@/components/ui/skeleton";

import { ComplaintRulesSkeleton } from "./complaint-rules-skeleton";
import { ComplaintsSkeleton } from "./complaints-skeleton";

export function ComplaintsPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-stack-text">
        <Skeleton className="h-6 w-1/4 max-tablet:w-2/3" />
        <Skeleton className="h-3 w-1/2 max-tablet:w-full" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3">
          <Skeleton className="h-6 w-1/4" />
          <ComplaintsSkeleton />
        </div>
        <ComplaintRulesSkeleton />
      </div>
    </div>
  );
}
// F8 while its code loads (F8 §8): the header's lines, three cards and the side card as blocks.
