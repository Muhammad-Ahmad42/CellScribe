import type { WriteOptions } from "@/lib/store";

import type {
  SenderEntry,
  SenderEntryCreate,
  SenderEntryPage,
} from "../schemas/sender-entry-schema";
import type { SettingsReadOptions } from "./agent-settings-service";

export const SENDERS_PAGE_SIZE = 50;

export type SenderKeyOptions = Pick<WriteOptions, "idempotencyKey">;

export interface SenderAllowlistService {
  list(
    workspaceId: string,
    cursor: string | null,
    options?: SettingsReadOptions,
  ): Promise<SenderEntryPage>;
  add(
    workspaceId: string,
    body: SenderEntryCreate,
    options: SenderKeyOptions,
  ): Promise<SenderEntry>;
  remove(workspaceId: string, entryId: string): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// The sender allowlist service (J10 §6): pages of 50, newest first; an entry added with its key, and one removed.
