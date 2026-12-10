import type { KnowledgeCitation } from "../schemas/knowledge-schema";

export const citationsSample: KnowledgeCitation[] = [
  {
    issue_id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
    note_id: "019a8c41-7b22-7c33-8d44-9e55af66b701",
    cell_name: "NR_0412_2",
    day: "2026-11-17",
    excerpt:
      "PSCell change success on NR_0412_2 fell on 17 Nov to 51.5% against a normal of 74.5%.",
  },
  {
    issue_id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e02",
    note_id: "019a8c41-7b22-7c33-8d44-9e55af66b702",
    cell_name: "NR_0412_1",
    day: "2026-11-17",
    excerpt:
      "SgNB addition success on NR_0412_1 dipped with the same transport alarm as its neighbour.",
  },
  {
    issue_id: "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e03",
    note_id: "019a8c41-7b22-7c33-8d44-9e55af66b703",
    cell_name: "NR_0291_3",
    day: "2026-11-16",
    excerpt:
      "Handover success on NR_0291_3 recovered after the X2 link was restored.",
  },
];

const CELLS = [
  "NR_0187_1",
  "NR_0333_2",
  "LTE_1204_3",
  "NR_0412_3",
  "NR_0291_1",
];

function generated(documentId: string, index: number): KnowledgeCitation {
  const cell = CELLS[index % CELLS.length] ?? "NR_0187_1";
  const tail = documentId.slice(-2) + String(index).padStart(2, "0");
  return {
    issue_id: `019a8c3f-0000-7000-8000-00000000${tail}`,
    note_id: `019a8c42-0000-7000-8000-00000000${tail}`,
    cell_name: cell,
    day: `2026-11-${String(16 - index).padStart(2, "0")}`,
    excerpt: `${cell} moved outside its normal band; this document's checks applied.`,
  };
}

export function citationsOf(documentId: string, cited: number) {
  if (documentId.endsWith("e01")) return structuredClone(citationsSample);
  return Array.from({ length: Math.min(cited, 10) }, (_, index) =>
    generated(documentId, index),
  );
}
// Mock only: where D12's documents were cited (D12 §6): NR_0412_2's note on 17 Nov first, and generated notes for the others.
