import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const LINES = ["w-3/4", "w-2/3", "w-1/2"];
const ROWS = ["one", "two", "three", "four", "five"];

export function RecipientListDrawerSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <VisuallyHidden role="status">{label}</VisuallyHidden>
      <Skeleton className="h-6 w-1/3 rounded-full" />
      {LINES.map((width) => (
        <Skeleton key={width} className={`h-3 ${width}`} />
      ))}
      <div className="flex flex-col gap-1">
        {ROWS.map((row) => (
          <Skeleton key={row} className="h-control-sm w-full" />
        ))}
      </div>
    </div>
  );
}
// J11's drawer while the list loads (J11 §8): a 24 pill, three 14 lines and five 32-high rows.
