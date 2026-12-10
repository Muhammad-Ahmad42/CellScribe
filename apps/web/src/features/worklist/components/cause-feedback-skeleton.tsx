import { Skeleton } from "@/components/ui/skeleton";

const ROWS = [0, 1, 2] as const;

export function CauseFeedbackSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only" role="status">
        {label}
      </span>
      <Skeleton className="h-12 w-full" />
      <div className="flex flex-col gap-2">
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}
// O8 while the issue loads (O8 §8): a 48-high cause row and three 32-high radio rows, busy.
