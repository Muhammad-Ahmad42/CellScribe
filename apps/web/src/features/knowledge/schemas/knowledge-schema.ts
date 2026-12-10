import {
  type components,
  knowledgeIndexStateValues,
  knowledgeKindValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type KnowledgeDocument = components["schemas"]["KnowledgeDocument"];
export type KnowledgeDocumentPage =
  components["schemas"]["KnowledgeDocumentPage"];
export type KnowledgeAccepted =
  components["schemas"]["KnowledgeDocumentAccepted"];
export type KnowledgeCitation = components["schemas"]["KnowledgeCitation"];
export type KnowledgeCitationPage =
  components["schemas"]["KnowledgeCitationPage"];
export type KnowledgeKind = components["schemas"]["KnowledgeKind"];
export type KnowledgeIndexState = components["schemas"]["KnowledgeIndexState"];
export type KnowledgeWithheld = components["schemas"]["WithheldAction"];

export const KNOWLEDGE_KINDS = knowledgeKindValues;

export interface KnowledgeFilters {
  q?: string;
  kind?: KnowledgeKind;
  cursor?: string;
  limit?: number;
}

export interface KnowledgeUpload {
  title: string;
  kind: KnowledgeKind;
  file: File;
}

const text = z.string().check(z.minLength(1));
const count = z.int().check(z.gte(0));
const instant = z.iso.datetime({ offset: true });

export const knowledgeDocumentSchema = z.object({
  id: z.uuid(),
  title: text,
  kind: z.enum(knowledgeKindValues),
  added_by: z.nullable(z.object({ id: z.uuid(), name: text })),
  added_at: instant,
  cited_count: count,
  passage: z.nullable(z.string()),
  index_state: z.enum(knowledgeIndexStateValues),
});

export const knowledgePageSchema = z.object({
  data: z.array(knowledgeDocumentSchema),
  next_cursor: z.nullable(text),
  total: count,
  indexing: count,
  allowed_actions: z.array(z.literal("add")),
  withheld_actions: z.array(
    z.object({
      action: text,
      code: z.enum(withheldActionCodeValues),
      reason: text,
      required_roles: z.array(text),
    }),
  ),
});

export const knowledgeAcceptedSchema = z.object({
  document: knowledgeDocumentSchema,
  job: z.object({ id: text }),
});

export const knowledgeCitationPageSchema = z.object({
  data: z.array(
    z.object({
      issue_id: z.uuid(),
      note_id: z.uuid(),
      cell_name: text,
      day: z.iso.date(),
      excerpt: z.string(),
    }),
  ),
  next_cursor: z.nullable(text),
});
// D12's types from the contract and the Zod schemas of its reads and write (D12 §6): the page, the added document, the citations.
