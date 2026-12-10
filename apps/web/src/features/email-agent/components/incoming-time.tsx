"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type IncomingTimeProps = { at: string; shown: string; full: string };

export function IncomingTime({ at, shown, full }: IncomingTimeProps) {
  return (
    <DeferredTooltip content={full}>
      <time
        dateTime={at}
        tabIndex={0}
        className="rounded-sm text-secondary whitespace-nowrap text-text-muted tabular-nums focus-visible:focus-ring"
      >
        <span aria-hidden="true">{shown}</span>
        <VisuallyHidden>{full}</VisuallyHidden>
      </time>
    </DeferredTooltip>
  );
}
// The email's time (F5 §12, P59): "Today 07:05" shown, its date, time and zone in a tooltip and its accessible name.
