"use client";

import { IconButton } from "@/components/ui/icon-button";
import { bellGlyph } from "@/components/ui/icons";
import { fillCount } from "@/lib/counts";
import { useFrameCount } from "@/lib/frame";

import type { FrameWords } from "./frame-words";

export function BellTrigger({ words }: { words: FrameWords }) {
  const view = useFrameCount("unread");
  const counts = words.counts.notifications;
  const label =
    view.kind === "error"
      ? counts.notLoaded
      : view.kind === "some"
        ? fillCount(counts.unread, view.count)
        : counts.label;
  return (
    <IconButton
      icon={bellGlyph}
      iconSize="lg"
      label={label}
      dot={view.kind === "some"}
      aria-haspopup="menu"
    />
  );
}
// The bell until O3 fills its slot: named with the frame's unread count, the dot above 0, no dot when the count failed (C1 §8).
