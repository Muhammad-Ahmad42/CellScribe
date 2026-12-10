import type { WriteOptions } from "@/lib/store";

import type {
  KnowledgeAccepted,
  KnowledgeCitationPage,
  KnowledgeDocumentPage,
  KnowledgeFilters,
  KnowledgeUpload,
} from "../schemas/knowledge-schema";

export interface KnowledgeReadOptions {
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
}

export interface KnowledgeService {
  listDocuments(
    workspaceId: string,
    filters: KnowledgeFilters,
    options?: KnowledgeReadOptions,
  ): Promise<KnowledgeDocumentPage>;
  addDocument(
    workspaceId: string,
    upload: KnowledgeUpload,
    options: WriteOptions & KnowledgeReadOptions,
  ): Promise<KnowledgeAccepted>;
  listCitations(
    workspaceId: string,
    documentId: string,
    options?: KnowledgeReadOptions,
  ): Promise<KnowledgeCitationPage>;
  subscribe?(listener: () => void): () => void;
}
// The knowledge service (D12 §6, §7): a page of documents by search and kind, the upload of one, and where a document was cited.
