"use client";

import { useEffect, useEffectEvent } from "react";

import { pluralTemplate } from "@/lib/format";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HealthMoreState } from "../store/network-health-store";

export function useHealthMoreAnnounce(
  more: HealthMoreState,
  words: NetworkHealthWords,
  say: (message: string) => void,
) {
  const tell = useEffectEvent((count: number) =>
    say(pluralTemplate(words.heatmap.foot.moreSaid, count)),
  );
  useEffect(() => {
    if (more.status === "idle" && more.added > 0) tell(more.added);
  }, [more.status, more.added]);
}
// D6's "Show more" announcement for the sites (D6 §7): "{count} more loaded" in the page's one polite line once a page joins.
