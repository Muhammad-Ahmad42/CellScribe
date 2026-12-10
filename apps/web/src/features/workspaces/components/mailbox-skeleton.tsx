import { Skeleton } from "@/components/ui/skeleton";

export function MailboxSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-card-tight">
      <div className="flex h-control-sm items-center">
        <Skeleton className="h-3 w-3/4" />
      </div>
      <div className="flex h-control items-center justify-between gap-3">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-3 w-2/5" />
      </div>
      <Skeleton className="h-3 w-4/5" />
      <Skeleton className="h-skeleton-block w-full rounded-md" />
      <Skeleton className="h-control-sm w-1/2" />
    </div>
  );
}
// The mailbox card's body while the setup loads (B5 §8): the address, the time zone, its line, the banner and the button.
