import { Skeleton } from "@/components/ui/skeleton";

const PAIRS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const ROWS = [0, 1, 2] as const;

export function FigureSourceSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only" role="status">
        {label}
      </span>
      <div className="grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-2">
        {PAIRS.map((pair) => (
          <div key={pair} className="contents">
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}
// O5 while it loads (O5 §8): eight 12-high pairs in the facts' two columns, then three 32-high rows, busy.
