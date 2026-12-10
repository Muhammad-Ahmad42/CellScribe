import type { WriteOptions } from "@/lib/store";

import type {
  OrganisationWorkspace,
  OrganisationWorkspacePage,
} from "../schemas/organisation-workspaces-schema";

export interface OrganisationWorkspacesService {
  listWorkspaces(
    organisationId: string,
    cursor?: string | null,
  ): Promise<OrganisationWorkspacePage>;
  assignMeAdmin(
    organisationId: string,
    workspaceId: string,
    userId: string,
    options: WriteOptions,
  ): Promise<OrganisationWorkspace>;
  subscribe?(listener: () => void): () => void;
}
// The organisation workspaces service (I1 §6): a page of the organisation's workspaces, and making the caller a workspace's admin.
