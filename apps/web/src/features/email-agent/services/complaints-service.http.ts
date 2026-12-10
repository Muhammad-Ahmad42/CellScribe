import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import {
  complaintApprovalSchema,
  complaintPageSchema,
  complaintSchema,
} from "../schemas/complaint-schema";
import { type ComplaintsService, draftVersion } from "./complaints-service";
import { repliesService } from "./replies-service.http";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/complaints`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

async function read(workspaceId: string, complaintId: string) {
  const response = await http.get<unknown>(
    `${base(workspaceId)}/${pathSegment(complaintId)}`,
  );
  const complaint = parsed(complaintSchema, response.data, "complaint");
  return { complaint, version: draftVersion(complaint) };
}

export const complaintsService: ComplaintsService = {
  async listComplaints(workspaceId, filters, options) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: { limit: filters.limit, cursor: filters.cursor },
      signal: options?.signal,
    });
    return parsed(complaintPageSchema, response.data, "complaints list");
  },
  getComplaint: read,
  async saveDraft(workspaceId, { complaintId, replyId, body }, options) {
    await repliesService.updateReply(workspaceId, replyId, body, options);
    return read(workspaceId, complaintId);
  },
  async sendForApproval(workspaceId, complaintId, contentHash, options) {
    const path = `${base(workspaceId)}/${pathSegment(complaintId)}/send-for-approval`;
    const response = await http.post<unknown>(
      path,
      { content_hash: contentHash },
      { headers: writeHeaders({ ...options, ifMatch: null }) },
    );
    return parsed(complaintApprovalSchema, response.data, "send for approval");
  },
};
// The live complaints service: the list and one complaint, the draft saved through F5's PATCH, and the send for approval with its key.
