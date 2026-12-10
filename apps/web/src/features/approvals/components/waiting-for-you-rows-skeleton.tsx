import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["one", "two", "three"];

export function WaitingForYouRowsSkeleton() {
  return (
    <div className="flex flex-col gap-stack-tight pointer-coarse:gap-0">
      {ROWS.map((row) => (
        <span
          key={row}
          className="flex items-center pointer-coarse:min-h-target-touch"
        >
          <Skeleton className="h-4 w-full" />
        </span>
      ))}
    </div>
  );
}
// The card's three rows in skeleton (D1 §8), as far apart as the rows they stand for, on coarse pointers too.
