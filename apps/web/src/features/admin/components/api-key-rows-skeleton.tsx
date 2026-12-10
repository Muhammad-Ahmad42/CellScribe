import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

export function ApiKeyRowsSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-2">
      <VisuallyHidden>{label}</VisuallyHidden>
      {[0, 1, 2, 3, 4].map((row) => (
        <Skeleton key={row} className="h-table-row" />
      ))}
    </div>
  );
}
// J15's loading of the keys card (J15 §8): five table rows, 48 high, in skeleton, marked busy.
