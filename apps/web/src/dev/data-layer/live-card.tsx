"use client";

import { Card } from "@/components/ui/card";
import { clockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { useLiveStatus } from "@/lib/realtime";

import type { DataWords } from "./data-words";

export function LiveCard({ words }: { words: DataWords["live"] }) {
  const { connected, paused } = useLiveStatus();
  return (
    <Card padding="screen" className="flex flex-col items-start gap-3">
      <h2 className="m-0 text-label tracking-label text-text-muted">
        {words.heading}
      </h2>
      <p className="m-0 text-body text-text">
        {connected ? words.connected : words.notConnected}
      </p>
      {paused ? (
        <Pill tone="warning" icon={clockGlyph}>
          {words.paused}
        </Pill>
      ) : null}
    </Card>
  );
}
// The data page's live status: connected or not, and the "Live updates paused" pill once 30 s pass without the stream (P54).
