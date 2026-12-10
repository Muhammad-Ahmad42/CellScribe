import type { WriteOutcome } from "@/lib/store";

import type { Complaint } from "../schemas/complaint-schema";
import { complaintsService } from "../services";
import type { ComplaintStore } from "./complaint-store";

export function saveComplaintDraft(
  store: ComplaintStore,
  workspaceId: string,
  text: string,
  { version: opened }: { version: string | null },
): Promise<WriteOutcome<Complaint>> {
  const complaint = store.getState().resource.data;
  const replyId = complaint?.draft?.reply_id;
  if (!complaint || !replyId) {
    return Promise.resolve({ ok: true, data: null });
  }
  return store.getState().write(
    "edit",
    async (options) => {
      const save = { complaintId: complaint.id, replyId, body: text };
      const read = await complaintsService.saveDraft(
        workspaceId,
        save,
        options,
      );
      return { data: read.complaint, version: read.version };
    },
    { version: opened, body: text },
  );
}

export async function sendComplaintForApproval(
  store: ComplaintStore,
  workspaceId: string,
): Promise<WriteOutcome<Complaint>> {
  const complaint = store.getState().resource.data;
  const hash = complaint?.draft?.content_hash;
  if (!complaint || !hash) return { ok: true, data: null };
  const outcome = await store.getState().write(
    "send",
    async ({ idempotencyKey }) => {
      await complaintsService.sendForApproval(workspaceId, complaint.id, hash, {
        idempotencyKey,
      });
      return null;
    },
    { version: null, body: hash },
  );
  if (!outcome.ok && outcome.error.status === 409) {
    await store.getState().refresh();
  }
  return outcome;
}
// F8's writes: the draft's edit with the version it opened on, and the send for approval with the draft's hash, one key for each press.
