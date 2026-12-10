import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { WorkspacesSkeleton } from "./workspaces-skeleton";

export function WorkspacesPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-3 w-full" />
        </div>
        <Skeleton className="h-control w-1/5 max-tablet:w-full" />
      </div>
      <Card padding="none" className="overflow-hidden">
        <WorkspacesSkeleton />
      </Card>
    </div>
  );
}
// I1 while its code loads (I1 §8): the header's lines and button, and the table card with five rows as blocks.
