import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { RunIssuesRows } from "./run-issues-rows";

export function RunIssuesSkeleton({ className }: { className?: string }) {
  return (
    <Card padding="none" aria-busy="true" className={className}>
      <div className="flex items-center justify-between ps-card-inline pe-4 pt-card-head-start pb-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-control-sm w-1/3" />
      </div>
      <RunIssuesRows />
    </Card>
  );
}
// E6's issues while they first load (E6 §8): the toolbar and eight 48-high rows, busy for assistive technology.
