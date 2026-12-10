import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { DevicesSkeleton } from "./devices-skeleton";

export function DevicesPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-3 w-full" />
        </div>
        <Skeleton className="h-control w-1/5 max-tablet:w-full" />
      </div>
      <Card padding="none" className="overflow-hidden">
        <DevicesSkeleton />
      </Card>
    </div>
  );
}
// J16 while its code loads (J16 §8): the title and line as blocks, the button, and five rows in the table's frame.
