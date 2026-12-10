export const KNOWLEDGE_VARIANT_NAMES = [
  "knowledgeLong",
  "knowledgeNoMatch",
  "knowledgeSearchFails",
  "knowledgeMoreFails",
  "knowledgeCitationsFail",
  "knowledgeAddTooLarge",
  "knowledgeAddWrongType",
  "knowledgeAddFails",
  "knowledgeAddRateLimited",
] as const;

export type KnowledgeVariant = (typeof KNOWLEDGE_VARIANT_NAMES)[number];

export const KNOWLEDGE_BASE_VARIANTS: readonly string[] =
  KNOWLEDGE_VARIANT_NAMES;
// D12's switcher variants (D12 §6, §8): 60 documents, a search with no match or failing, Show more and citations failing, each add refusal.
