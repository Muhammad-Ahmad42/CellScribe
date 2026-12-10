import { appError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  KnowledgeAccepted,
  KnowledgeCitationPage,
  KnowledgeUpload,
} from "../schemas/knowledge-schema";
import { knowledgeService } from "../services";

export type KnowledgeAddStore = ResourceStore<KnowledgeAccepted>;
export type KnowledgeCitationsStore = ResourceStore<KnowledgeCitationPage>;

export const knowledgeAddKey = (workspaceId: string) =>
  `knowledge.add:${workspaceId}`;

export const knowledgeCitationsKey = (workspaceId: string, id: string) =>
  `knowledge.citations:${workspaceId}:${id}`;

export function createKnowledgeAddStore(): KnowledgeAddStore {
  return createResourceStore<KnowledgeAccepted>(
    async () => {
      throw appError("defect", { title: "An upload has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function addDocument(
  store: KnowledgeAddStore,
  workspaceId: string,
  upload: KnowledgeUpload,
  onProgress: (percent: number) => void,
) {
  const { title, kind, file } = upload;
  const body = { title, kind, name: file.name, size: file.size };
  return store.getState().write(
    "add",
    async (options) => ({
      data: await knowledgeService.addDocument(workspaceId, upload, {
        ...options,
        onProgress,
      }),
    }),
    { version: null, body },
  );
}

export function createKnowledgeCitationsStore(
  workspaceId: string,
  documentId: string,
): KnowledgeCitationsStore {
  return createResourceStore<KnowledgeCitationPage>(
    async ({ signal }) => ({
      data: await knowledgeService.listCitations(workspaceId, documentId, {
        signal,
      }),
    }),
    { isEmpty: (page) => page.data.length === 0 },
  );
}
// D12's other stores (D12 §7): the keyed upload reused on its retries with its progress, and one document's citations.
