import type { FetchContext, WriteOptions } from "@/lib/store";

import type {
  GrantDuration,
  SupportGrant,
  SupportGrantCreate,
  SupportGrantPage,
  SupportStaff,
} from "../schemas/support-grants-schema";

export type GrantListState = "active" | "past";

export interface SupportGrantsService {
  list(
    workspaceId: string,
    state: GrantListState,
    cursor: string | null,
    context?: FetchContext,
  ): Promise<SupportGrantPage>;
  staff(workspaceId: string, context?: FetchContext): Promise<SupportStaff>;
  grant(
    workspaceId: string,
    body: SupportGrantCreate,
    options: WriteOptions,
  ): Promise<SupportGrant>;
  extend(
    workspaceId: string,
    grantId: string,
    hours: GrantDuration,
    options: WriteOptions,
  ): Promise<SupportGrant>;
  end(
    workspaceId: string,
    grantId: string,
    options: WriteOptions,
  ): Promise<SupportGrant>;
  subscribe?(listener: () => void): () => void;
}
// J21's support service (J21 §6): active and past grants, the support staff, and grant, extend and end.
