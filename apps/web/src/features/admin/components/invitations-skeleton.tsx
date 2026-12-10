import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const ROWS = ["first", "second", "third", "fourth", "fifth"];

export function InvitationsSkeleton({ label }: { label: string }) {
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
          className="flex h-table-row items-center border-b border-border px-card-compact-inline last:border-b-0"
        >
          <Skeleton className="h-3 w-3/5" />
        </div>
      ))}
    </Card>
  );
}
// B6's table while it loads (B6 §8): five rows 48 high in skeleton in the table's card, marked busy.
