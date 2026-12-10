import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["to", "cc", "subject"];
const LINES = ["a", "b", "c", "d", "e", "f"];

export function SendSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-icon-lg w-full" />
        ))}
      </div>
      <div className="flex flex-col gap-card-tight rounded-control-lg border border-border bg-surface-1 px-4 py-3">
        {LINES.map((line) => (
          <Skeleton key={line} className="h-3 w-full" />
        ))}
        <Skeleton className="h-control-sm w-1/2" />
      </div>
      <Skeleton className="h-pill w-1/2 rounded-full" />
    </div>
  );
}
// O6's loading form (O6 §8): three rows, a block of six lines and a chip, and a pill, in the layout of the message.
