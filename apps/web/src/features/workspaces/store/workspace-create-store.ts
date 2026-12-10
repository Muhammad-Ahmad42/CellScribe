import { appError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type {
  WorkspaceCreate,
  WorkspaceCreated,
} from "../schemas/organisation-schema";
import { workspaceService } from "../services";

export type WorkspaceCreateStore = ResourceStore<WorkspaceCreated>;

export const WORKSPACE_CREATE_KEY = "workspaces.create";

export function createWorkspaceCreateStore(): WorkspaceCreateStore {
  return createResourceStore<WorkspaceCreated>(
    async () => {
      throw appError("defect", { title: "A creation has nothing to read." });
    },
    { isEmpty: () => false },
  );
}

export function createWorkspace(
  store: WorkspaceCreateStore,
  organisationId: string,
  body: WorkspaceCreate,
) {
  return store.getState().write(
    "create",
    async (options) => ({
      data: await workspaceService.createWorkspace(
        organisationId,
        body,
        options,
      ),
    }),
    { version: null, body },
  );
}
// B3's creation in its registry: one write keyed by its body, so a retry of the same request reuses its Idempotency-Key.
