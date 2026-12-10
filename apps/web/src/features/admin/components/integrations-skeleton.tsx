import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

export function ConnectionRowsSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <VisuallyHidden>{label}</VisuallyHidden>
      {[0, 1].map((row) => (
        <div key={row} className="flex items-center gap-3">
          <Skeleton className="size-icon-tile rounded-md" />
          <div className="flex min-w-0 grow flex-col gap-1">
            <Skeleton className="h-icon-lg w-1/2" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-control-sm w-12" />
        </div>
      ))}
    </div>
  );
}
// J15's loading of a connections card (J15 §8): two rows in skeleton, the tile, two lines and the Test button, marked busy.
