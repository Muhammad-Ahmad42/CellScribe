import type { WriteOptions } from "@/lib/store";

import type {
  ApproverCandidate,
  Approvers,
  ApproversUpdate,
} from "../schemas/approvers-schema";
import type { SettingsReadOptions, Versioned } from "./agent-settings-service";

export interface ApproversService {
  get(
    workspaceId: string,
    options?: SettingsReadOptions,
  ): Promise<Versioned<Approvers>>;
  replace(
    workspaceId: string,
    body: ApproversUpdate,
    options: WriteOptions,
  ): Promise<Versioned<Approvers>>;
  candidates(
    workspaceId: string,
    subject: string,
    options?: SettingsReadOptions,
  ): Promise<ApproverCandidate[]>;
  subscribe?(listener: () => void): () => void;
}
// The approvers service (J10 §6): GET the groups with their ETag, PUT the whole form with If-Match, and who may be named per type.
