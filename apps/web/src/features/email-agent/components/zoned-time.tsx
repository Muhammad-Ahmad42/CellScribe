import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatClock } from "@/lib/format";

type ZonedTimeProps = {
  at: string;
  zone: string;
  name: string;
  className?: string;
};

export function ZonedTime({ at, zone, name, className }: ZonedTimeProps) {
  const time = formatClock(at, zone);
  return (
    <time dateTime={at} className={className}>
      <span aria-hidden="true">{time}</span>
      <VisuallyHidden>{fillTemplate(name, { time, zone })}</VisuallyHidden>
    </time>
  );
}
// A clock time on F5 (F5 §12, P59): shown as "08:14", read as "08:14, Asia/Riyadh time".
