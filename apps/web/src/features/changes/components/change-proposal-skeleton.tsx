import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["one", "two", "three"];

function card(name: string, className?: string) {
  return (
    <Card key={name} padding="screen" className={className}>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-1/3" />
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-control w-full" />
        ))}
      </div>
    </Card>
  );
}

export function ChangeProposalSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {["change", "rollback", "kpis"].map((name) => card(name))}
        </div>
        {card("decision", "max-desktop:order-first")}
      </div>
    </div>
  );
}
// D14's skeleton (D14 §8): the header, three cards and the decision card, each a title line and three rows.
