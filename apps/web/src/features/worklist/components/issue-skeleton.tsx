import { Skeleton } from "@/components/ui/skeleton";

import { ActionsSkeleton } from "./actions-skeleton";
import { IssueCardsSkeleton } from "./issue-cards-skeleton";
import { NoteSkeleton } from "./note-skeleton";

export function IssueSkeleton() {
  return (
    <>
      <div aria-busy="true" className="flex flex-col gap-2">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-6 w-1/2" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-pill w-1/12 rounded-full" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <IssueCardsSkeleton />
        </div>
        <div className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide">
          <NoteSkeleton />
          <ActionsSkeleton />
        </div>
      </div>
    </>
  );
}
// D4 while it loads (D4 §8): the header, the main column's cards and the aside's, each in its own shape and busy.
