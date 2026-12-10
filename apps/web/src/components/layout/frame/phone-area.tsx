"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { clockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { useLiveStatus } from "@/lib/realtime";

type PhoneAreaProps = { label: string | null; paused: string };

export function PhoneArea({ label, paused }: PhoneAreaProps) {
  const live = useLiveStatus();
  const { text, tip } = useCutText();
  if (live.paused) {
    return (
      <Pill tone="warning" icon={clockGlyph} className="min-w-0 tablet:hidden">
        {paused}
      </Pill>
    );
  }
  if (!label) return null;
  return (
    <DeferredTooltip content={label} describes={false} side="bottom" {...tip}>
      <span
        ref={text}
        className="min-w-0 truncate text-control font-semibold tablet:hidden"
      >
        {label}
      </span>
    </DeferredTooltip>
  );
}
// The phone top bar's middle (C1 §10, P54): the area's label, in a Tooltip while cut (B58), none on A8 and A9, or the paused pill.
