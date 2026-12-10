import { Skeleton } from "@/components/ui/skeleton";

const ROWS = Array.from({ length: 8 }, (_, index) => index);

export function ColumnMappingSkeleton({
  toolbar = true,
}: {
  toolbar?: boolean;
}) {
  return (
    <div aria-hidden="true" className="flex flex-col">
      {toolbar ? (
        <div className="flex flex-col gap-2 ps-card-inline pe-4 pt-card-head-start pb-3">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ) : null}
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center gap-4 border-b border-border ps-card-inline pe-4"
        >
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-3 w-1/12" />
          <Skeleton className="h-control w-1/3" />
          <Skeleton className="h-pill w-1/12" />
        </div>
      ))}
    </div>
  );
}
// J8's mapping while it loads (J8 §8): the toolbar's two lines and eight rows of 48 in the frame's own layout.
