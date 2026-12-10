import { Skeleton } from "@/components/ui/skeleton";

const LINE = "flex h-icon-lg items-center";
const ACTION = "h-control w-32 max-tablet:w-full";

export function RunHeaderSkeleton() {
  return (
    <div data-crumbs="" aria-busy="true" className="flex flex-col gap-2">
      <div className={LINE}>
        <Skeleton className="h-3 w-1/4" />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-1/2 flex-col gap-stack-text max-tablet:w-full">
          <div className="text-page-title">
            <Skeleton className="inline-block h-6 w-2/3 align-middle" />
          </div>
          <div className={LINE}>
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-tablet:w-full">
          <Skeleton className={ACTION} />
          <Skeleton className={ACTION} />
        </div>
      </div>
    </div>
  );
}
// E6's header while its code or run loads (E6 §8): crumbs, title, meta line and two actions as blocks, as tall as the header.
