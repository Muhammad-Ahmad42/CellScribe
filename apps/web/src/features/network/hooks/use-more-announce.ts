"use client";

import { useEffect, useEffectEvent } from "react";

import { fill } from "../lib/cell-page-figures";
import type { MoreState } from "../store/cell-page-list-stores";

export function useMoreAnnounce(
  more: MoreState,
  template: string,
  announce: (line: string) => void,
) {
  const tell = useEffectEvent((count: number) =>
    announce(fill(template, { count })),
  );
  useEffect(() => {
    if (more.status === "idle" && more.added > 0) tell(more.added);
  }, [more.status, more.added]);
}
// D5's "Show more" announcement (D5 §12): "{count} more loaded" in the page's one polite live region once a page joins.
