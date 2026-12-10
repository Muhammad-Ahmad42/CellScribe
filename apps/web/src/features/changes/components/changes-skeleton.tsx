import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function ChangesSkeleton() {
  return (
    <div aria-busy="true" data-changes-skeleton>
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center border-t border-border px-card-inline"
        >
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}
// Eight 48-high rows while D9's changes first load (D9 §8), in the table card.
