import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { ComplianceMainSkeleton } from "./compliance-main-skeleton";

const ROWS = ["a", "b", "c", "d"] as const;

export function CompliancePacksSkeleton() {
  return (
    <div
      className="flex flex-wrap items-start gap-page-region"
      aria-busy="true"
    >
      <Card
        padding="side"
        className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
      >
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-skeleton-block w-full" />
        ))}
      </Card>
      <div className="min-w-0 grow-2 basis-detail-main">
        <ComplianceMainSkeleton />
      </div>
    </div>
  );
}
// G3's body while the packs load: the Packs card with four rows and the main column's four cards, in the page's own layout.
