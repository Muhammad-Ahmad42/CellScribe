import { Skeleton } from "@/components/ui/skeleton";

const ROWS = Array.from({ length: 8 }, (_, index) => index);

export function RolesSummarySkeleton() {
  return (
    <div className="flex flex-col">
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex justify-between gap-3 border-t border-border py-rule-row first:border-t-0"
        >
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-2/5" />
        </div>
      ))}
    </div>
  );
}
// The role summary's eight rows in skeleton while J4 loads (J4 §8).
