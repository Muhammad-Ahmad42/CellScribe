import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function SiteListSkeleton() {
  return (
    <div className="flex flex-col" aria-busy="true" data-site-skeleton>
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex h-table-row items-center border-b border-border"
        >
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}
// Eight list rows in skeleton while the sites first load (D6 §8).
