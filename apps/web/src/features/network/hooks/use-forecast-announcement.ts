"use client";

import { useCallback, useState } from "react";

import { pluralTemplate } from "@/lib/format";

import type { ForecastWords } from "../lib/forecast-words";
import type { ForecastList } from "../store/forecasts-store";

type Held = { key: string; count: number; message: string };

function nextLine(
  held: Held,
  list: ForecastList,
  key: string,
  group: string,
  words: ForecastWords,
): string | null {
  if (held.key !== key) {
    return pluralTemplate(words.announce.group, list.total, { group });
  }
  const added = list.rows.length - held.count;
  return added > 0 ? pluralTemplate(words.announce.more, added) : null;
}

export function useForecastAnnouncement(
  list: ForecastList | null,
  key: string,
  group: string,
  words: ForecastWords,
) {
  const [held, setHeld] = useState<Held | null>(null);
  const say = useCallback(
    (message: string) =>
      setHeld((before) => (before ? { ...before, message } : before)),
    [],
  );
  if (!list) return { heard: held?.message ?? "", say };
  const count = list.rows.length;
  if (!held) {
    setHeld({ key, count, message: "" });
    return { heard: "", say };
  }
  const line = nextLine(held, list, key, group, words);
  if (line !== null) {
    setHeld({ key, count, message: line });
    return { heard: line, say };
  }
  if (count !== held.count) setHeld({ ...held, count });
  return { heard: held.message, say };
}
// D8's one polite line (D8 §12): the count after a group change, the rows "Show more" added, a chosen cell; nothing on the first load.
