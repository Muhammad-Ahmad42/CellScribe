import { now } from "@/lib/clock";
import { onMockControlsChanged, problemFixtures, runMock } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { scenarioFor } from "@/lib/mock/controls";
import { mockMember } from "@/lib/session/mocks/mock-member";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { citationsOf } from "../mocks/knowledge-citations.fixtures";
import {
  findDocument,
  keepAdded,
  type KnowledgeShape,
  pageOf,
} from "../mocks/knowledge-mock-read";
import {
  failKnowledge,
  KNOWLEDGE_SOURCE as SOURCE,
  knowledgeProblems,
  knowledgeVariant as variant,
} from "../mocks/knowledge-source";
import type { KnowledgeAccepted } from "../schemas/knowledge-schema";
import type { KnowledgeService } from "./knowledge-service";

const STEP_MS = 250;
const STEPS = [30, 70, 100];

const WITHHELD = {
  action: "add",
  code: "missing_capability" as const,
  reason: "Needs the Workspace admin role.",
  required_roles: ["Workspace admin"],
};

function member(workspaceId: string) {
  const found = workspaceId === NORTH.id ? mockMember(workspaceId) : null;
  return found ?? failKnowledge(knowledgeProblems.notFound);
}

function shapeOf(): KnowledgeShape {
  if (scenarioFor(SOURCE) === "partial") return "indexing";
  if (variant() === "knowledgeLong") return "long";
  return variant() === "knowledgeNoMatch" ? "noMatch" : "sample";
}

const accessOf = (may: boolean) =>
  may
    ? { allowed_actions: ["add" as const], withheld_actions: [] }
    : { allowed_actions: [], withheld_actions: [WITHHELD] };

const ADD_FAILURES = {
  knowledgeAddTooLarge: knowledgeProblems.tooLarge,
  knowledgeAddWrongType: knowledgeProblems.wrongType,
  knowledgeAddFails: problemFixtures.timeout,
  knowledgeAddRateLimited: problemFixtures.rateLimited,
} as const;

function addRefusal() {
  const chosen = variant();
  if (!chosen || !(chosen in ADD_FAILURES)) return null;
  return ADD_FAILURES[chosen as keyof typeof ADD_FAILURES];
}

const EMPTY_PAGE = {
  data: [],
  next_cursor: null,
  total: 0,
  indexing: 0,
  ...accessOf(true),
};

async function report(onProgress?: (percent: number) => void) {
  for (const step of STEPS) {
    await new Promise((done) => setTimeout(done, STEP_MS));
    onProgress?.(step);
  }
}

const kept = createMockIdempotency<KnowledgeAccepted>();

export const knowledgeService: KnowledgeService = {
  listDocuments: (workspaceId, filters) =>
    runMock(
      SOURCE,
      () => {
        const access = accessOf(member(workspaceId).can("knowledge.manage"));
        if (filters.q && variant() === "knowledgeSearchFails") {
          failKnowledge(problemFixtures.timeout);
        }
        if (filters.cursor && variant() === "knowledgeMoreFails") {
          failKnowledge(problemFixtures.timeout);
        }
        return pageOf(shapeOf(), filters, access);
      },
      { empty: EMPTY_PAGE },
    ),
  addDocument: (workspaceId, upload, options) =>
    runMock(SOURCE, async () => {
      const who = member(workspaceId);
      await report(options.onProgress);
      const refusal = addRefusal();
      if (refusal) failKnowledge(refusal);
      const { title, kind, file } = upload;
      const request = { title, kind, name: file.name, size: file.size };
      return kept.run(options.idempotencyKey, request, () => {
        const row = {
          id: crypto.randomUUID(),
          ...{ title, kind, cited_count: 0, passage: null },
          added_by: { id: who.userId, name: who.userName },
          added_at: new Date(now()).toISOString().replace(".000", ""),
          index_state: "indexing" as const,
        };
        keepAdded(row, title);
        return { document: row, job: { id: String(Date.now()) } };
      });
    }),
  listCitations: (workspaceId, documentId) =>
    runMock(SOURCE, () => {
      member(workspaceId);
      const found = findDocument(documentId);
      if (!found) failKnowledge(knowledgeProblems.notFound);
      if (variant() === "knowledgeCitationsFail") {
        failKnowledge(problemFixtures.timeout);
      }
      return {
        data: citationsOf(documentId, found.cited_count),
        next_cursor: null,
      };
    }),
  subscribe: (listener) => onMockControlsChanged(listener, SOURCE),
};
// The mock knowledge service: North's documents by shape, search, kind and page, the upload with its progress, and the citations.
