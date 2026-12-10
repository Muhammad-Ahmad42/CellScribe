import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [1, 2, 3, 4, 5, 6];

export function WorkspaceSettingsKpiSkeleton() {
  return (
    <ul aria-hidden="true">
      {ROWS.map((row) => (
        <li
          key={row}
          className="flex h-table-row items-center gap-4 border-b border-border px-3 last:border-b-0"
        >
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/12" />
          <Skeleton className="h-3 w-1/6" />
          <Skeleton className="h-3 w-1/6" />
        </li>
      ))}
    </ul>
  );
}
// J6's KPI rows while they load (J6 §8): six table rows of 48 in skeleton.
