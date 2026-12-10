"use client";

import { useCallback, useState } from "react";

import { pluralTemplate } from "@/lib/format";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HeatmapList } from "../store/network-health-store";

type Held = { key: string | null; count: number; message: string };

const START: Held = { key: null, count: 0, message: "" };

function nextLine(
  held: Held,
  list: HeatmapList,
  key: string,
  words: NetworkHealthWords,
): string | null {
  if (held.key !== key) {
    const group = list.group?.name;
    return group
      ? pluralTemplate(words.groupSaid, list.total, { group })
      : words.groupsSaid;
  }
  const added = list.rows.length - held.count;
  return added > 0 ? pluralTemplate(words.heatmap.foot.moreSaid, added) : null;
}

export function useHealthAnnouncement(
  list: HeatmapList | null,
  key: string,
  words: NetworkHealthWords,
) {
  const [held, setHeld] = useState<Held>(START);
  const say = useCallback(
    (message: string) => setHeld((before) => ({ ...before, message })),
    [],
  );
  if (!list) return { heard: held.message, say };
  const count = list.rows.length;
  if (held.key === null) {
    setHeld({ ...held, key, count });
    return { heard: held.message, say };
  }
  const line = nextLine(held, list, key, words);
  if (line !== null) {
    setHeld({ key, count, message: line });
    return { heard: line, say };
  }
  if (count !== held.count) setHeld({ ...held, count });
  return { heard: held.message, say };
}
// D6's one polite line (D6 §12): the count after a group change, the rows "Show more" added, the view and the site chosen.
