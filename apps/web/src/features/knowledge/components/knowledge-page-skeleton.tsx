import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { KnowledgeSkeleton } from "./knowledge-skeleton";

export function KnowledgePageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-3 w-full" />
        </div>
        <Skeleton className="h-control w-1/5 max-tablet:w-full" />
      </div>
      <Skeleton className="h-control w-1/2 max-tablet:w-full" />
      <Card padding="none" className="overflow-hidden">
        <KnowledgeSkeleton />
      </Card>
    </div>
  );
}
// D12 while its code loads (D12 §8): the header's lines and button, the search row and five rows as blocks.
