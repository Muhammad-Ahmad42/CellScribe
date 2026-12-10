import type {
  KnowledgeDocument,
  KnowledgeDocumentPage,
  KnowledgeFilters,
} from "../schemas/knowledge-schema";
import {
  documentSeeds,
  documentsLongSeeds,
  INDEXING_IDS,
} from "./knowledge-documents.fixtures";

const PAGE_SIZE = 50;

export type KnowledgeShape = "sample" | "indexing" | "long" | "noMatch";

type Held = KnowledgeDocument & { body: string };

const added: Held[] = [];

export function keepAdded(document: KnowledgeDocument, body: string) {
  added.unshift({ ...document, body });
}

export const forgetAdded = () => void added.splice(0);

function seedsOf(shape: KnowledgeShape): Held[] {
  const seeds = shape === "long" ? documentsLongSeeds : documentSeeds;
  const reading = shape === "indexing" ? INDEXING_IDS : [];
  const rows = seeds.map((seed) => ({
    ...seed,
    passage: null,
    index_state: reading.includes(seed.id) ? "indexing" : seed.index_state,
  }));
  return [...added, ...rows];
}

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

function scoreOf(row: Held, words: readonly string[]): number {
  const held = new Set(wordsOf(`${row.title} ${row.body}`));
  return words.filter((word) => held.has(word)).length;
}

function searched(rows: Held[], q: string, shape: KnowledgeShape): Held[] {
  const words = wordsOf(q);
  if (!words.length) return rows;
  if (shape === "noMatch") return [];
  return rows
    .filter((row) => row.index_state === "ready")
    .map((row) => ({ row, score: scoreOf(row, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ row }) => ({ ...row, passage: row.body }));
}

export function pageOf(
  shape: KnowledgeShape,
  filters: KnowledgeFilters,
  access: Pick<KnowledgeDocumentPage, "allowed_actions" | "withheld_actions">,
): KnowledgeDocumentPage {
  const all = seedsOf(shape);
  const kinded = filters.kind
    ? all.filter((row) => row.kind === filters.kind)
    : all;
  const matching = searched(kinded, filters.q ?? "", shape);
  const from = Number(filters.cursor ?? 0) || 0;
  const to = from + (filters.limit ?? PAGE_SIZE);
  const data = matching
    .slice(from, to)
    .map((row) => ({ ...row, body: undefined }));
  return structuredClone({
    data,
    next_cursor: to < matching.length ? String(to) : null,
    total: matching.length,
    indexing: all.filter((row) => row.index_state === "indexing").length,
    ...access,
  });
}

export const findDocument = (id: string) =>
  [...added, ...documentSeeds, ...documentsLongSeeds].find(
    (row) => row.id === id,
  ) ?? null;
// Mock only: D12's documents as the API would page them: added ones first, the kind, a ranked search with its passage, 50 a page.
