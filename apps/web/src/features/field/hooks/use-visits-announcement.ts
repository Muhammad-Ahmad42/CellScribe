"use client";

import { useState } from "react";

import { pluralTemplate } from "@/lib/format";

import type { VisitsWords } from "../lib/visits-words";
import type { VisitList } from "../store/visits-store";

type Held = { key: string; message: string };

export function useVisitsAnnouncement(
  list: VisitList | null,
  dayText: string,
  words: VisitsWords,
) {
  const [held, setHeld] = useState<Held>({ key: "", message: "" });
  const total = list?.total ?? null;
  const key = `${dayText}:${total}`;
  if (total !== null && held.key !== key) {
    const message = pluralTemplate(words.announce.visits, total, {
      day: dayText,
    });
    setHeld({ key, message });
  }
  const say = (message: string) => setHeld({ key: held.key, message });
  return { heard: held.message, say };
}
// K13's one polite line (K13 §12): the day's count when it loads, then an assignment, a plan or a chosen cell as it happens.
