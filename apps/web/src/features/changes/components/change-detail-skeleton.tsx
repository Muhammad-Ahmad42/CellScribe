import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { VerificationChartSkeleton } from "./verification-chart-skeleton";

const ROWS = ["one", "two", "three", "four"];

function tableRows() {
  return (
    <div className="flex flex-col gap-2">
      {ROWS.map((row) => (
        <Skeleton key={row} className="h-control-sm w-full" />
      ))}
    </div>
  );
}

export function ChangeDetailSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card
          padding="screen"
          className="flex flex-col gap-3 desktop:col-start-2"
        >
          <Skeleton className="h-pill w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-control w-full" />
          <Skeleton className="h-control w-full" />
        </Card>
        <div className="flex flex-col gap-4 desktop:col-start-1 desktop:row-start-1">
          <Card padding="screen" className="flex flex-col gap-3">
            <Skeleton className="h-control w-1/3" />
            <VerificationChartSkeleton />
          </Card>
          <Card padding="screen">{tableRows()}</Card>
          <Card padding="screen">{tableRows()}</Card>
        </div>
      </div>
    </div>
  );
}
// D10's skeleton (D10 §8): the header, the headline and chart, two tables of four rows and the Verdict card, in the page's own layout.
