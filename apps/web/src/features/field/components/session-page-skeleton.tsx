import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["one", "two", "three", "four"];

export function SessionPageSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card padding="none" className="overflow-hidden">
            <Skeleton className="m-4 h-control w-1/2" />
            <Skeleton className="aspect-4/3 w-full rounded-none max-tablet:aspect-square" />
          </Card>
          <Card padding="screen" className="flex flex-col gap-2">
            {ROWS.map((row) => (
              <Skeleton key={row} className="h-control-sm w-full" />
            ))}
          </Card>
        </div>
        <Card padding="side" className="flex flex-col gap-3">
          {ROWS.map((row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </Card>
      </div>
    </div>
  );
}
// K14 while its session loads (K14 §8): the meta line, the map's block, four result rows and the About lines, in the page's layout.
