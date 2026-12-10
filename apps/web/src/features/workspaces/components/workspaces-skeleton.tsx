import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4] as const;

export function WorkspacesSkeleton() {
  return (
    <div aria-busy="true" data-workspaces-skeleton>
      {ROWS.map((row) => (
        <div
          key={row}
          className="grid h-table-row grid-cols-5 items-center gap-4 border-b border-border px-card-inline last:border-b-0"
        >
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/2 justify-self-end" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}
// Five 48-high rows in I1's columns while its workspaces first load (I1 §8).
