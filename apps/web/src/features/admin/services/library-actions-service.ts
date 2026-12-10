import type { WriteOptions } from "@/lib/store";

import type {
  LibraryAction,
  LibraryActionCreate,
  LibraryActionList,
  LibraryActionUpdate,
} from "../schemas/library-action-schema";

export interface LibraryActionsService {
  list(
    workspaceId: string,
    options: { retired: boolean; signal?: AbortSignal },
  ): Promise<LibraryActionList>;
  create(
    workspaceId: string,
    body: LibraryActionCreate,
    options: WriteOptions,
  ): Promise<LibraryAction>;
  update(
    workspaceId: string,
    actionId: string,
    body: LibraryActionUpdate,
    options: WriteOptions,
  ): Promise<LibraryAction>;
  retire(
    workspaceId: string,
    actionId: string,
    options: WriteOptions,
  ): Promise<LibraryAction>;
  subscribe?(listener: () => void): () => void;
}
// The library actions service (J13 §6): the whole library, then add, edit with If-Match, and retire with If-Match.
