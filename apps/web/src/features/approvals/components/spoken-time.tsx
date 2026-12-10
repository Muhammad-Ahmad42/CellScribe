import { VisuallyHidden } from "@/components/ui/visually-hidden";

type SpokenTimeProps = {
  shown: string;
  spoken: string;
  dateTime: string;
  className?: string;
};

export function SpokenTime({
  shown,
  spoken,
  dateTime,
  className,
}: SpokenTimeProps) {
  return (
    <time dateTime={dateTime} className={className}>
      <span aria-hidden="true">{shown}</span>
      <VisuallyHidden>{spoken}</VisuallyHidden>
    </time>
  );
}
// A time shown short and read in full (E7 §12): "waiting 2 h" read as "waiting 2 hours", a clock time read with its zone.
