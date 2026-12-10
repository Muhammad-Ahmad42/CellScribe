import { heldSend } from "@/lib/external-sends";
import type { WriteOutcome } from "@/lib/store";

import type { BoundDecision } from "../lib/bound-decision";
import type { Reply } from "../schemas/reply-schema";
import { repliesService } from "../services";
import type { ReplyStore } from "./reply-store";

export async function decideReply(
  store: ReplyStore,
  workspaceId: string,
  { approvalId, body }: BoundDecision,
): Promise<WriteOutcome<Reply>> {
  const kind = store.getState().resource.data?.kind ?? "external_reply";
  const held = heldSend(kind, body.decision);
  if (held) return { ok: false, error: held };
  const outcome = await store.getState().write(
    "decide",
    async (options) => {
      await repliesService.decide(workspaceId, approvalId, body, options);
      return null;
    },
    { version: null, body: { approvalId, ...body } },
  );
  if (outcome.ok) await store.getState().load();
  return outcome;
}

export function saveReply(
  store: ReplyStore,
  workspaceId: string,
  replyId: string,
  text: string,
  { version: opened }: { version: string | null },
): Promise<WriteOutcome<Reply>> {
  return store.getState().write(
    "edit",
    async (options) => {
      const { reply, version } = await repliesService.updateReply(
        workspaceId,
        replyId,
        text,
        options,
      );
      return { data: reply, version };
    },
    { version: opened, body: text },
  );
}
// F5's writes: a bound decision under a key of its own body, refused while its send is held; an edit with the version it opened on.
