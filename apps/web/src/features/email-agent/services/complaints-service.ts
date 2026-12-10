import type { WriteOptions } from "@/lib/store";

import type {
  Complaint,
  ComplaintApproval,
  ComplaintPage,
} from "../schemas/complaint-schema";

export interface ComplaintFilters {
  cursor?: string;
  limit?: number;
}

export interface ComplaintReadOptions {
  signal?: AbortSignal;
}

export interface ComplaintRead {
  complaint: Complaint;
  version: string | null;
}

export interface DraftSave {
  complaintId: string;
  replyId: string;
  body: string;
}

export interface ComplaintsService {
  listComplaints(
    workspaceId: string,
    filters: ComplaintFilters,
    options?: ComplaintReadOptions,
  ): Promise<ComplaintPage>;
  getComplaint(
    workspaceId: string,
    complaintId: string,
  ): Promise<ComplaintRead>;
  saveDraft(
    workspaceId: string,
    save: DraftSave,
    options: WriteOptions,
  ): Promise<ComplaintRead>;
  sendForApproval(
    workspaceId: string,
    complaintId: string,
    contentHash: string,
    options: Pick<WriteOptions, "idempotencyKey">,
  ): Promise<ComplaintApproval>;
  subscribe?(listener: () => void): () => void;
}

export const draftVersion = (complaint: Complaint): string | null =>
  complaint.draft ? `"${complaint.draft.version}"` : null;
// The complaints service (F8 §6): the list, one complaint with its draft's version, the draft's edit and the send for approval.
