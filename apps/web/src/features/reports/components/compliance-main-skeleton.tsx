import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["summary", "kpis", "cells", "note"] as const;

export function ComplianceMainSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-4" aria-busy="true">
      {CARDS.map((card) => (
        <Card key={card} padding="screen" className="flex flex-col gap-3">
          <Skeleton className="h-skeleton-block w-1/3" />
          <Skeleton className="h-skeleton-block w-full" />
          <Skeleton className="h-skeleton-block w-full" />
        </Card>
      ))}
    </div>
  );
}
// G3's main column while a pack loads: its four cards as skeletons in their own layout.
