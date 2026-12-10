"use client";

import { clockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { useLiveStatus } from "@/lib/realtime";

type PausedPillProps = { label: string; className?: string };

export function PausedPill({ label, className }: PausedPillProps) {
  const { paused } = useLiveStatus();
  if (!paused) return null;
  return (
    <Pill tone="warning" icon={clockGlyph} ground className={className}>
      {label}
    </Pill>
  );
}
// "Live updates paused" (P54): a warning pill on its solid ground, with the clock, after 30 s without the stream; gone when it returns.
