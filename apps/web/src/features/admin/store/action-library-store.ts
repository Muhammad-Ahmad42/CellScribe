import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  CauseFamily,
  LibraryAction,
  LibraryActionCreate,
  LibraryActionUpdate,
  WithheldAction,
} from "../schemas/library-action-schema";
import {
  type ActionLibraryCausesService,
  actionLibraryCausesService,
  type LibraryActionsService,
  libraryActionsService,
} from "../services";

export interface ActionLibrary {
  families: CauseFamily[];
  actions: LibraryAction[];
  truncated: boolean;
  withheld: WithheldAction[];
  retired: boolean;
}

export type ActionLibraryStore = ResourceStore<ActionLibrary>;

type Services = {
  actions: LibraryActionsService;
  causes: ActionLibraryCausesService;
};

const SERVICES: Services = {
  actions: libraryActionsService,
  causes: actionLibraryCausesService,
};

export const actionLibraryStoreKey = (workspaceId: string, retired: boolean) =>
  `admin.actionLibrary:${workspaceId}:${retired ? "all" : "offered"}`;

export function createActionLibraryStore(
  workspaceId: string,
  retired: boolean,
  services: Services = SERVICES,
): ActionLibraryStore {
  return createResourceStore<ActionLibrary>(
    async ({ signal }) => {
      const [causes, list] = await Promise.all([
        services.causes.list(workspaceId, { signal }),
        services.actions.list(workspaceId, { retired, signal }),
      ]);
      const { data: actions, truncated, withheld_actions: withheld } = list;
      return {
        data: { families: causes.data, actions, truncated, withheld, retired },
      };
    },
    { isEmpty: () => false, invalidatedBy: services.actions.subscribe },
  );
}

export const actionLibrarySource = (
  workspaceId: string,
  retired: boolean,
): ReadSource<ActionLibrary> => ({
  key: actionLibraryStoreKey(workspaceId, retired),
  events: ["reset"],
  create: () => createActionLibraryStore(workspaceId, retired),
});

function merged(library: ActionLibrary, answer: LibraryAction): ActionLibrary {
  const others = library.actions.filter((each) => each.id !== answer.id);
  const gone = answer.retired_at !== null && !library.retired;
  const at = library.actions.findIndex((each) => each.id === answer.id);
  const actions = gone
    ? others
    : at < 0
      ? [...library.actions, answer]
      : library.actions.map((each) => (each.id === answer.id ? answer : each));
  return { ...library, actions };
}

function settle(store: ActionLibraryStore, answer: LibraryAction) {
  const held = store.getState().resource.data;
  return held ? { data: merged(held, answer) } : null;
}

const versionOf = (action: LibraryAction) => `"${action.version}"`;

export function addLibraryAction(
  store: ActionLibraryStore,
  workspaceId: string,
  body: LibraryActionCreate,
  service: LibraryActionsService = libraryActionsService,
) {
  return store
    .getState()
    .write(
      "add",
      async (options) =>
        settle(store, await service.create(workspaceId, body, options)),
      { body, version: null },
    );
}

export function updateLibraryAction(
  store: ActionLibraryStore,
  workspaceId: string,
  action: LibraryAction,
  body: LibraryActionUpdate,
  service: LibraryActionsService = libraryActionsService,
) {
  return store
    .getState()
    .write(
      `edit:${action.id}`,
      async (options) =>
        settle(
          store,
          await service.update(workspaceId, action.id, body, options),
        ),
      { body, version: versionOf(action) },
    );
}

export function retireLibraryAction(
  store: ActionLibraryStore,
  workspaceId: string,
  action: LibraryAction,
  service: LibraryActionsService = libraryActionsService,
) {
  return store
    .getState()
    .write(
      `retire:${action.id}`,
      async (options) =>
        settle(store, await service.retire(workspaceId, action.id, options)),
      { version: versionOf(action) },
    );
}
// J13's store in the workspace registry (J13 §5, §6): the cause list and the library read together, each write merged by its answer.
