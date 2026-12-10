"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const COMMA = ", ";

type ZoneTipProps = { label: string; zone: string };

export function ZoneTip({ label, zone }: ZoneTipProps) {
  return (
    <DeferredTooltip content={zone}>
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {label}
        <VisuallyHidden>
          {COMMA}
          {zone}
        </VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// A label that names the time zone in a tooltip and its accessible name, with no new visible text (P59).
