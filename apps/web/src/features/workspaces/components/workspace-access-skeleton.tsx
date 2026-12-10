import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const ROWS = ["first", "second", "third", "fourth", "fifth"];

export function WorkspaceAccessSkeleton({ label }: { label: string }) {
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
          className="flex flex-col justify-center gap-2 border-b border-border px-card-compact-inline py-4 last:border-b-0"
        >
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-3 w-3/5" />
        </div>
      ))}
    </Card>
  );
}
// I2's table while it loads (I2 §8): five rows in skeleton with two lines for the person, marked busy.
