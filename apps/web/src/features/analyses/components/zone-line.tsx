"use client";

import type { ReactNode } from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

type ZoneLineProps = {
  clock: ZoneClock;
  tip: string;
  hidden: string;
  children: ReactNode;
};

export function ZoneLine({ clock, tip, hidden, children }: ZoneLineProps) {
  const { zone, now } = clock;
  return (
    <DeferredTooltip
      content={fillTemplate(tip, { zone, offset: zoneOffset(zone, now) })}
      side="bottom"
    >
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {children}
        <VisuallyHidden>{fillTemplate(hidden, { zone })}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A date or time line that names its zone (P59): a tooltip on hover and on focus, and the zone at the end of its accessible text.
