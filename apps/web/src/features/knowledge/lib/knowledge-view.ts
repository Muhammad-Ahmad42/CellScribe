import {
  displayName,
  fillTemplate,
  formatDayWithYear,
  formatInstantDayWithYear,
  pluralTemplate,
} from "@/lib/format";

import type {
  KnowledgeCitation,
  KnowledgeDocument,
  KnowledgeIndexState,
  KnowledgeKind,
} from "../schemas/knowledge-schema";
import type { KnowledgeWords } from "./knowledge-words";

export interface DocumentView {
  id: string;
  title: string;
  kind: KnowledgeKind;
  kindLabel: string;
  added: string;
  addedTip: string | null;
  cited: string;
  citedNone: boolean;
  passage: string | null;
  state: KnowledgeIndexState;
}

export function documentView(
  row: KnowledgeDocument,
  zone: string,
  words: KnowledgeWords,
): DocumentView {
  const day = formatInstantDayWithYear(row.added_at, zone);
  const name = row.added_by ? displayName(row.added_by.name) : null;
  const added = name
    ? fillTemplate(words.added.by, { name, day })
    : fillTemplate(words.added.noName, { day });
  const none = row.cited_count === 0;
  return {
    id: row.id,
    title: displayName(row.title),
    kind: row.kind,
    kindLabel: words.kinds[row.kind],
    added,
    addedTip: name ? null : words.added.noNameTip,
    cited: none
      ? words.cited.none
      : pluralTemplate(words.cited.count, row.cited_count),
    citedNone: none,
    passage: row.passage === null ? null : displayName(row.passage),
    state: row.index_state,
  };
}

export const citationDay = (
  citation: KnowledgeCitation,
  words: KnowledgeWords,
) =>
  fillTemplate(words.row.day, {
    cell: displayName(citation.cell_name),
    day: formatDayWithYear(citation.day),
  });

const SIZE = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const KB = 1024;

export function formatSize(bytes: number): string {
  if (bytes < KB * KB) return `${SIZE.format(Math.max(bytes / KB, 0.1))} KB`;
  return `${SIZE.format(bytes / (KB * KB))} MB`;
}
// D12's rows as the screen writes them (D12 §6): names as plain text, the added line in the workspace zone, the true zero, sizes.
