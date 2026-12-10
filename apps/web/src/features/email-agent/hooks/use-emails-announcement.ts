"use client";

import { useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { EmailsWords } from "../lib/emails-words";
import type { EmailListItem } from "../schemas/emails-schema";

type Held = { key: string; processing: ReadonlySet<string>; message: string };

function processingIds(items: readonly EmailListItem[]): ReadonlySet<string> {
  return new Set(
    items.filter(({ state }) => state === "processing").map(({ id }) => id),
  );
}

function leftLine(
  items: readonly EmailListItem[],
  before: ReadonlySet<string>,
  words: EmailsWords,
): string | null {
  const left = items.find(
    ({ id, state }) => before.has(id) && state !== "processing",
  );
  if (!left) return null;
  const state = words.states[left.state].toLocaleLowerCase();
  return fillTemplate(words.announce, { subject: left.subject, state });
}

export function useEmailsAnnouncement(
  items: readonly EmailListItem[] | null,
  key: string,
  words: EmailsWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (!items) return held?.message ?? "";
  const processing = processingIds(items);
  if (!held) {
    setHeld({ key, processing, message: "" });
    return "";
  }
  if (held.key !== key) {
    const message = pluralTemplate(words.foot.showing, items.length);
    setHeld({ key, processing, message });
    return message;
  }
  const line = leftLine(items, held.processing, words);
  const changed = processing.size !== held.processing.size || line !== null;
  if (!changed) return held.message;
  const message = line ?? held.message;
  setHeld({ key, processing, message });
  return message;
}
// F2's one polite line (F2 §12): the count after a filter change, an email leaving Processing once, and nothing on the first load.
