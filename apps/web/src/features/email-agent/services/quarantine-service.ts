import type { WriteOptions } from "@/lib/store";

import type {
  AllowlistEntry,
  QuarantinedEmail,
  QuarantinePage,
  QuarantineReleaseAccepted,
} from "../schemas/quarantine-schema";

export interface QuarantineFilters {
  cursor?: string;
  limit?: number;
}

export interface QuarantineReadOptions {
  signal?: AbortSignal;
}

export type QuarantineKeyOptions = Pick<WriteOptions, "idempotencyKey">;

export interface QuarantineService {
  list(
    workspaceId: string,
    filters: QuarantineFilters,
    options?: QuarantineReadOptions,
  ): Promise<QuarantinePage>;
  get(
    workspaceId: string,
    emailId: string,
    options?: QuarantineReadOptions,
  ): Promise<QuarantinedEmail>;
  release(
    workspaceId: string,
    emailId: string,
    options: QuarantineKeyOptions,
  ): Promise<QuarantineReleaseAccepted>;
  allowSender(
    workspaceId: string,
    emailId: string,
    options: QuarantineKeyOptions,
  ): Promise<AllowlistEntry>;
  remove(
    workspaceId: string,
    emailId: string,
    options: QuarantineKeyOptions,
  ): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// The quarantine service (F7 §6): the held emails, one held email, and its three writes, each with one key per press.
