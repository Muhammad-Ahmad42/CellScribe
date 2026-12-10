import type { WriteOptions } from "@/lib/store";

import type {
  WorkspaceCreate,
  WorkspaceCreated,
} from "../schemas/organisation-schema";

export interface WorkspaceService {
  createWorkspace(
    organisationId: string,
    body: WorkspaceCreate,
    options: WriteOptions,
  ): Promise<WorkspaceCreated>;
}
// The workspace service (B3 §6): creates a workspace with its hosted mailbox under an Idempotency-Key.
