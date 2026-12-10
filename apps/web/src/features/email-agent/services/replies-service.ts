import type { WriteOptions } from "@/lib/store";

import type { ApprovalDecision, Reply } from "../schemas/reply-schema";
import type { SentReplyPage } from "../schemas/sent-reply-schema";

export interface ReplyRead {
  reply: Reply;
  version: string | null;
}

export interface SentFilters {
  release?: "on_its_own" | "after_approval";
  kind?: Reply["kind"][];
  day?: string;
  cursor?: string;
  limit?: number;
}

export interface SentReadOptions {
  signal?: AbortSignal;
}

export interface RepliesExport {
  name: string;
  blob: Blob;
  rows: number;
}

export interface RepliesService {
  listReplies(
    workspaceId: string,
    filters: SentFilters,
    options?: SentReadOptions,
  ): Promise<SentReplyPage>;
  exportReplies(
    workspaceId: string,
    filters: Omit<SentFilters, "cursor" | "limit">,
    options?: SentReadOptions,
  ): Promise<RepliesExport>;
  getReply(workspaceId: string, replyId: string): Promise<ReplyRead>;
  updateReply(
    workspaceId: string,
    replyId: string,
    body: string,
    options: WriteOptions,
  ): Promise<ReplyRead>;
  decide(
    workspaceId: string,
    approvalId: string,
    body: ApprovalDecision,
    options: WriteOptions,
  ): Promise<void>;
  subscribe?(listener: () => void): () => void;
}
// The replies service (F5 §6): read a reply with its version, edit its text with If-Match, decide its approval, and the mock's signal.
