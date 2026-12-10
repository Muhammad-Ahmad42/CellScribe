import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["first", "second", "third", "fourth"];

export function NotificationPreferencesSkeleton() {
  return (
    <ul aria-hidden="true">
      {ROWS.map((key) => (
        <li
          key={key}
          className="flex items-center justify-between gap-4 border-t border-border px-card-inline py-3 first:border-t-0"
        >
          <span className="flex w-1/2 flex-col gap-stack-text">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-full" />
          </span>
          <Skeleton className="h-switch-height w-switch-width rounded-full" />
        </li>
      ))}
    </ul>
  );
}
// J2's rows while they load (J2 §8): a line over a line at the start, and a block the size of the Switch at the end.
