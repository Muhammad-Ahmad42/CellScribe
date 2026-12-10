import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const ROWS = Array.from({ length: 5 }, (_, index) => index);

export function SitesSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col px-card-inline py-2">
      <VisuallyHidden role="status">{label}</VisuallyHidden>
      {ROWS.map((row) => (
        <span
          key={row}
          className="flex h-table-row items-center gap-4 border-t border-border first:border-t-0"
        >
          <Skeleton className="h-3 w-1/5" />
          <Skeleton className="h-3 w-1/5" />
          <Skeleton className="h-3 w-1/5" />
          <Skeleton className="h-3 w-1/12" />
          <Skeleton className="ms-auto h-3 w-1/12" />
        </span>
      ))}
    </div>
  );
}
// J9 loading (J9 §8): five rows in the shape of its columns inside the table card, busy, with a status line for screen readers.
