import { Rail, type RailHome } from "@/components/layout/rail";
import { RailHomeLink } from "@/components/layout/rail-home-link";
import { Skeleton } from "@/components/ui/skeleton";
import { mergeClasses } from "@/lib/styling/variants";

type RailSkeletonProps = {
  label: string;
  home: RailHome;
  busy: boolean;
  compact?: boolean;
  className?: string;
};

const ROWS = ["first", "second", "third", "fourth", "fifth"] as const;

export function RailSkeleton({
  label,
  home,
  busy,
  compact = false,
  className,
}: RailSkeletonProps) {
  const row = compact ? "size-control rounded-full" : "h-nav-item rounded-full";
  const head = (
    <>
      <RailHomeLink home={home} compact={compact} />
      {busy ? ROWS.map((key) => <Skeleton key={key} className={row} />) : null}
      {busy ? <Skeleton className={mergeClasses(row, "mt-auto")} /> : null}
    </>
  );
  return (
    <Rail
      label={label}
      head={head}
      groups={[]}
      compact={compact}
      aria-busy={busy || undefined}
      className={className}
    />
  );
}
// The rail while /v1/me loads (C1 §8): the logo row, five item-shaped skeletons and one at the foot; the logo row alone when it failed.
