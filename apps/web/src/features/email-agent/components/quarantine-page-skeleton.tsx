import { Card } from "@/components/ui/card";

import { HeldPanelSkeleton } from "./held-panel-skeleton";
import { HeldCardsSkeleton } from "./quarantine-skeleton";

export function QuarantinePageSkeleton() {
  return (
    <div className="flex flex-wrap items-start gap-page-region">
      <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3">
        <HeldCardsSkeleton />
      </div>
      <Card padding="side" className="min-w-0 grow basis-detail-side">
        <HeldPanelSkeleton />
      </Card>
    </div>
  );
}
// F7 while its code loads (P147): the list's cards and the panel in skeleton, laid out as the page is.
