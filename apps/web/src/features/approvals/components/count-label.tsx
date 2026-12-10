import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const DOT = " · ";
const COMMA = ", ";

const spoken = (label: string, count: number) => [label, count].join(COMMA);

type CountLabelProps = {
  label: string;
  count: number | null;
  failed?: boolean;
};

export function CountLabel({ label, count, failed }: CountLabelProps) {
  if (count === null) {
    return (
      <span>
        {label}
        {failed ? null : (
          <span aria-hidden="true">
            {DOT}
            <Skeleton className="inline-block h-3 w-4 align-middle" />
          </span>
        )}
      </span>
    );
  }
  return (
    <span>
      <span aria-hidden="true">
        {label}
        {DOT}
        {count}
      </span>
      <VisuallyHidden>{spoken(label, count)}</VisuallyHidden>
    </span>
  );
}
// A label with its count, "Waiting for you · 3", read "Waiting for you, 3"; a skeleton holds the count while it loads, not once it failed.
