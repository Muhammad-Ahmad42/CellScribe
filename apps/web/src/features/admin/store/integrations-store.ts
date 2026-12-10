import type { ReadSource } from "@/lib/reads";
import {
  createResourceStore,
  type ResourceStore,
  withoutSecrets,
} from "@/lib/store";

import type {
  Integration,
  IntegrationCreate,
  IntegrationList,
} from "../schemas/integrations-schema";
import { type IntegrationsService, integrationsService } from "../services";

export type IntegrationsStore = ResourceStore<IntegrationList>;

export const integrationsStoreKey = (workspaceId: string) =>
  `admin.integrations:${workspaceId}`;

export function createIntegrationsStore(
  workspaceId: string,
  service: IntegrationsService = integrationsService,
): IntegrationsStore {
  return createResourceStore<IntegrationList>(
    async ({ signal }) => ({
      data: await service.list(workspaceId, { signal }),
    }),
    { isEmpty: () => false, invalidatedBy: service.subscribe },
  );
}

export const integrationsSource = (
  workspaceId: string,
): ReadSource<IntegrationList> => ({
  key: integrationsStoreKey(workspaceId),
  events: ["reset"],
  create: () => createIntegrationsStore(workspaceId),
});

function merged(list: IntegrationList, answer: Integration): IntegrationList {
  const known = list.data.some((each) => each.id === answer.id);
  const data = known
    ? list.data.map((each) => (each.id === answer.id ? answer : each))
    : [...list.data, answer];
  return { ...list, data };
}

function settle(store: IntegrationsStore, answer: Integration) {
  const held = store.getState().resource.data;
  return held ? { data: merged(held, answer) } : null;
}

export async function connectIntegration(
  store: IntegrationsStore,
  workspaceId: string,
  body: IntegrationCreate,
  service: IntegrationsService = integrationsService,
) {
  const fingerprint = await withoutSecrets(body);
  return store
    .getState()
    .write(
      "connect",
      async (options) =>
        settle(store, await service.connect(workspaceId, body, options)),
      { body: fingerprint, version: null },
    );
}

export function testIntegration(
  store: IntegrationsStore,
  workspaceId: string,
  integration: Integration,
  service: IntegrationsService = integrationsService,
) {
  return store
    .getState()
    .write(
      `test:${integration.id}`,
      async (options) =>
        settle(store, await service.test(workspaceId, integration.id, options)),
      { version: null },
    );
}
// J15's connections in the workspace registry (J15 §6.1): the list with its kind options, each write merged by its answer.
