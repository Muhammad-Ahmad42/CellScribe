import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { SenderEntry } from "../schemas/sender-entry-schema";
import type { AgentSettingsWords } from "./agent-settings-words";

export interface SenderRowView {
  entry: SenderEntry;
  pattern: string;
  domain: boolean;
  note: string | null;
  addedBy: string;
  day: string;
  when: string;
  byLine: string;
  byLineFull: string;
  removeName: string;
}

export function senderRowView(
  entry: SenderEntry,
  words: AgentSettingsWords["senders"],
  zone: string,
): SenderRowView {
  const day = formatInstantDayWithYear(entry.added_at, zone);
  const time = formatClock(entry.added_at, zone);
  const addedBy = displayName(entry.added_by.name);
  return {
    entry,
    pattern: entry.pattern,
    domain: entry.kind === "domain",
    note: entry.note ? displayName(entry.note) : null,
    addedBy,
    day,
    when: fillTemplate(words.addedAt, { day, time, zone }),
    byLine: fillTemplate(words.addedByLine, { name: addedBy, date: day }),
    byLineFull: fillTemplate(words.addedByLine, {
      name: addedBy,
      date: fillTemplate(words.addedAt, { day, time, zone }),
    }),
    removeName: fillTemplate(words.removeName, { pattern: entry.pattern }),
  };
}
// One allowlist row as shown (J10 §6): the sender, its note, who added it, "2 Nov 2026", and the time and zone for its name.
