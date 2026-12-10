import { Skeleton } from "@/components/ui/skeleton";
import { mergeClasses } from "@/lib/styling/variants";

type ShapeSkeletonProps = {
  size: readonly [number, number];
  fluid?: boolean;
  className?: string;
};

export function ShapeSkeleton({ size, fluid, className }: ShapeSkeletonProps) {
  const [width, height] = size;
  const scale = fluid
    ? { viewBox: `0 0 ${width} ${height}`, className: "block h-auto w-full" }
    : { width, height, className: "block max-w-full" };
  return (
    <span className={mergeClasses("relative block", className)}>
      <svg aria-hidden="true" {...scale} />
      <Skeleton className="absolute inset-0" />
    </span>
  );
}
// A skeleton in a chart's own token size (05 §8): as wide as its frame at the chart's ratio, or at the sparkline's drawn size.
