"use client";

import { useState } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { now } from "@/lib/clock";
import { fillTemplate, formatClock } from "@/lib/format";
import { useLiveStatus } from "@/lib/realtime";

import type { ProgressWords } from "../lib/progress-words";

type PausedLineProps = {
  zone: string;
  words: ProgressWords;
  onRefresh: () => void;
};

export function PausedLine({ zone, words, onRefresh }: PausedLineProps) {
  const { connected, paused } = useLiveStatus();
  const [lostAt, setLostAt] = useState<number | null>(null);
  if (connected && lostAt !== null) setLostAt(null);
  if (!connected && lostAt === null) setLostAt(now());
  if (!paused || lostAt === null) return null;
  const time = formatClock(lostAt, zone);
  return (
    <Banner tone="warning" compact icon={triangleAlertGlyph}>
      <span className="flex flex-wrap items-center gap-x-3">
        <span>{fillTemplate(words.paused.line, { time })}</span>
        <Button size="sm" onClick={onRefresh}>
          {words.paused.refresh}
        </Button>
      </span>
    </Banner>
  );
}
// E5's stale line (E5 §8): once the event stream has been down for 30 s, when it dropped and a "Refresh" that reads the run once.
