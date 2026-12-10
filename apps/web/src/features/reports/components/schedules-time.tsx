import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { fillTemplate } from "@/lib/format";

import type { Moment } from "../lib/schedules-text";

type SchedulesTimeProps = {
  at: string;
  moment: Moment;
  template: string;
  dayTime: string;
  href?: string | null;
};

export function SchedulesTime(props: SchedulesTimeProps) {
  const { at, moment, template, dayTime, href } = props;
  const shown = fillTemplate(dayTime, moment);
  const time = (
    <time dateTime={at} aria-label={moment.label}>
      {shown}
    </time>
  );
  const [before = "", after = ""] = template.split("{time}");
  const body = (
    <>
      {before}
      {time}
      {after}
    </>
  );
  if (!href) return <span>{body}</span>;
  return (
    <TextLink asChild className="self-start">
      <Link href={href}>{body}</Link>
    </TextLink>
  );
}
// A time on a card (J12 §6, §12): "19 Nov · 07:00" in a time element named with its zone, inside its line, a link to G2 when given one.
