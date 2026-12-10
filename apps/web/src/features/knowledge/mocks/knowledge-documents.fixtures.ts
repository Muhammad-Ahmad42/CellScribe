import type { KnowledgeDocument } from "../schemas/knowledge-schema";

const AZIZ = {
  id: "019a6f21-3c11-7a20-8b31-4c5d6e7f8a01",
  name: "Muhammad Aziz",
};
const SARA = { id: "019a6f21-3c11-7a20-8b31-4c5d6e7f8a02", name: "Sara Malik" };

type Seed = Omit<KnowledgeDocument, "passage"> & { body: string };

export const documentSeeds: readonly Seed[] = [
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    title: "Transport fault handling procedure",
    kind: "procedure",
    added_by: AZIZ,
    added_at: "2026-11-18T05:20:00Z",
    cited_count: 6,
    index_state: "ready",
    body: "When X2 or S1 transport alarms clear but PSCell change success stays low, check the microwave link margin before any parameter change.",
  },
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e02",
    title: "PSCell change troubleshooting guide",
    kind: "vendor_guide",
    added_by: SARA,
    added_at: "2026-11-12T09:05:00Z",
    cited_count: 4,
    index_state: "ready",
    body: "A PSCell change success below 70% with normal SgNB addition usually points to the X2 path or a timer mismatch between the anchor and the n78 cell.",
  },
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e03",
    title: "Fibre cut at site 0412 · resolution of INC-20931",
    kind: "past_resolution",
    added_by: AZIZ,
    added_at: "2026-11-08T14:40:00Z",
    cited_count: 5,
    index_state: "ready",
    body: "Transport loss on site 0412 after a fibre cut; traffic moved to the backup link and PSCell change success returned to normal within six hours.",
  },
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e04",
    title: "SgNB addition failure checklist",
    kind: "procedure",
    added_by: SARA,
    added_at: "2026-11-03T11:30:00Z",
    cited_count: 3,
    index_state: "ready",
    body: "Check the SgNB addition success per anchor cell, then the B1 threshold, then the transport between the eNodeB and the gNodeB.",
  },
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e05",
    title: "n78 antenna tilt parameter reference",
    kind: "vendor_guide",
    added_by: AZIZ,
    added_at: "2026-10-28T08:15:00Z",
    cited_count: 0,
    index_state: "ready",
    body: "Electrical tilt ranges, step sizes and the RET parameter names for n78 sector antennas, with the default tilt per band.",
  },
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e06",
    title: "Scanned site survey notes, North cluster",
    kind: "procedure",
    added_by: null,
    added_at: "2026-10-21T16:00:00Z",
    cited_count: 0,
    index_state: "failed",
    body: "",
  },
  {
    id: "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e07",
    title: "Call drop after handover · resolution of INC-19877",
    kind: "past_resolution",
    added_by: SARA,
    added_at: "2026-10-14T10:45:00Z",
    cited_count: 2,
    index_state: "ready",
    body: "Handover success fell on three LTE cells after a neighbour list import; the missing neighbours were added and call drops returned to normal.",
  },
];

export const INDEXING_IDS = [
  "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e02",
  "019a8e40-1a2b-7c3d-8e4f-5a6b7c8d9e04",
];

const KINDS = ["procedure", "vendor_guide", "past_resolution"] as const;
const TOPICS = ["Handover", "Throughput", "Availability", "RRC setup", "VoNR"];
const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST = Date.parse("2026-11-17T07:00:00Z");

function longSeed(index: number): Seed {
  const topic = TOPICS[index % TOPICS.length] ?? "Handover";
  const tail = String(index + 1).padStart(2, "0");
  return {
    id: `019a8e41-0000-7000-8000-0000000000${tail}`,
    title: `${topic} note ${index + 1}`,
    kind: KINDS[(index * 7) % KINDS.length] ?? "procedure",
    added_by: index % 2 ? AZIZ : SARA,
    added_at: new Date(FIRST - index * DAY_MS)
      .toISOString()
      .replace(".000", ""),
    cited_count: (index * 5) % 9,
    index_state: "ready",
    body: `${topic} checks for cells in the North region, step ${index + 1}.`,
  };
}

export const documentsLongSeeds: readonly Seed[] = Array.from(
  { length: 60 },
  (_, index) => longSeed(index),
);
// Mock only: D12's documents (D12 §6): the sample with a true zero and an unreadable file, the two being read, and 60 for paging.
