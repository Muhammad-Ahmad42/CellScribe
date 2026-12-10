import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const ROWS = ["first", "second", "third", "fourth", "fifth"];

export function UsersSkeleton({ label }: { label: string }) {
  return (
    <Card
      padding="none"
      aria-busy="true"
      role="status"
      className="flex min-w-0 flex-col overflow-hidden"
    >
      <VisuallyHidden>{label}</VisuallyHidden>
      {ROWS.map((row) => (
        <div
          key={row}
          className="flex min-h-table-row flex-col justify-center gap-1 border-b border-border px-card-compact-inline py-2 last:border-b-0"
        >
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      ))}
    </Card>
  );
}
// A J3 panel while it loads (J3 §8): five rows in skeleton, two lines in the first column, marked busy.
