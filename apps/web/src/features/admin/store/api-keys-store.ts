import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  ApiKey,
  ApiKeyCreate,
  ApiKeyScope,
} from "../schemas/api-keys-schema";
import type { WithheldAction } from "../schemas/integrations-schema";
import { type ApiKeysService, apiKeysService } from "../services";

export const API_KEYS_PAGE_SIZE = 50;

export interface ApiKeyList {
  items: ApiKey[];
  nextCursor: string | null;
  scopes: ApiKeyScope[];
  maxExpiryDays: number;
  canCreate: boolean;
  withheld: WithheldAction[];
}

export type ApiKeysStore = ResourceStore<ApiKeyList>;

export const apiKeysStoreKey = (workspaceId: string) =>
  `admin.apiKeys:${workspaceId}`;

export function createApiKeysStore(
  workspaceId: string,
  service: ApiKeysService = apiKeysService,
): ApiKeysStore {
  return createResourceStore<ApiKeyList>(
    async ({ signal }) => {
      const [page, scopes] = await Promise.all([
        service.list(workspaceId, {
          limit: API_KEYS_PAGE_SIZE,
          cursor: null,
          signal,
        }),
        service.scopes(workspaceId, { signal }),
      ]);
      return {
        data: {
          items: page.data,
          nextCursor: page.next_cursor,
          scopes: scopes.data,
          maxExpiryDays: scopes.max_expiry_days,
          canCreate: page.allowed_actions.includes("create"),
          withheld: page.withheld_actions,
        },
      };
    },
    { isEmpty: () => false, invalidatedBy: service.subscribe },
  );
}

export const apiKeysSource = (workspaceId: string): ReadSource<ApiKeyList> => ({
  key: apiKeysStoreKey(workspaceId),
  events: ["reset"],
  create: () => createApiKeysStore(workspaceId),
});

const held = (store: ApiKeysStore) => store.getState().resource.data;

export async function createApiKey(
  store: ApiKeysStore,
  workspaceId: string,
  body: ApiKeyCreate,
  service: ApiKeysService = apiKeysService,
) {
  const once = { secret: null as string | null, key: null as ApiKey | null };
  const outcome = await store.getState().write(
    "create",
    async (options) => {
      const made = await service.create(workspaceId, body, options);
      once.secret = made.secret;
      once.key = made.key;
      const list = held(store);
      if (!list) return null;
      return { data: { ...list, items: [made.key, ...list.items] } };
    },
    { body, version: null },
  );
  if (!outcome.ok) return { ok: false as const, error: outcome.error };
  return { ok: true as const, secret: once.secret, key: once.key };
}

export function revokeApiKey(
  store: ApiKeysStore,
  workspaceId: string,
  key: ApiKey,
  service: ApiKeysService = apiKeysService,
) {
  return store.getState().write(
    `revoke:${key.id}`,
    async (options) => {
      await service.revoke(workspaceId, key.id, options);
      const list = held(store);
      if (!list) return null;
      const items = list.items.filter((each) => each.id !== key.id);
      return { data: { ...list, items } };
    },
    { version: null },
  );
}

export function showMoreApiKeys(
  store: ApiKeysStore,
  workspaceId: string,
  service: ApiKeysService = apiKeysService,
) {
  const cursor = held(store)?.nextCursor ?? null;
  return store.getState().write(
    `more:${cursor}`,
    async () => {
      const page = await service.list(workspaceId, {
        limit: API_KEYS_PAGE_SIZE,
        cursor,
      });
      const list = held(store);
      if (!list) return null;
      const items = [...list.items, ...page.data];
      return { data: { ...list, items, nextCursor: page.next_cursor } };
    },
    { version: null },
  );
}
// J15's keys in the registry (J15 §6.2): a page with the scope choices; create passes the value on and never keeps it; revoke; more.
