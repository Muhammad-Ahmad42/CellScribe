import type { WriteOptions } from "@/lib/store";

import type {
  ApiKeyCreate,
  ApiKeyCreated,
  ApiKeyPage,
  ApiKeyScopeList,
} from "../schemas/api-keys-schema";

export interface ApiKeysService {
  list(
    workspaceId: string,
    options: { limit: number; cursor: string | null; signal?: AbortSignal },
  ): Promise<ApiKeyPage>;
  scopes(
    workspaceId: string,
    options: { signal?: AbortSignal },
  ): Promise<ApiKeyScopeList>;
  create(
    workspaceId: string,
    body: ApiKeyCreate,
    options: WriteOptions,
  ): Promise<ApiKeyCreated>;
  revoke(
    workspaceId: string,
    keyId: string,
    options: WriteOptions,
  ): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// The API keys service contract (J15 §6.2): a page of keys, the scope choices, create (the value once) and revoke.
