"use client";

import type { ReactNode } from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

type ReportZoneLineProps = {
  clock: ZoneClock;
  tip: string;
  hidden: string;
  children: ReactNode;
};

export function ReportZoneLine({
  clock,
  tip,
  hidden,
  children,
}: ReportZoneLineProps) {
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
// G2's meta line naming its zone (P59): a tooltip on hover and focus, and the zone at the end of its accessible text.
