import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { ChangesSkeleton } from "./changes-skeleton";

export function ChangesPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <div className="flex flex-col gap-stack-text">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <Card
          padding="none"
          className="min-w-0 grow-2 basis-detail-main overflow-hidden"
        >
          <ChangesSkeleton />
        </Card>
        <Card
          padding="side"
          className="grow basis-detail-side max-wide:basis-full"
        >
          <Skeleton className="h-4 w-1/2" />
        </Card>
      </div>
    </div>
  );
}
// D9's page skeleton while its code loads (P147): the header lines, eight table rows and the side card.
