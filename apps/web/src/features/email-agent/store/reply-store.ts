import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { Reply } from "../schemas/reply-schema";
import { repliesService } from "../services";

export type ReplyStore = ResourceStore<Reply>;

export const replyStoreKey = (workspaceId: string, replyId: string) =>
  `emailAgent.reply:${workspaceId}:${replyId}`;

export function createReplyStore(
  workspaceId: string,
  replyId: string,
): ReplyStore {
  return createResourceStore<Reply>(
    async () => {
      const { reply, version } = await repliesService.getReply(
        workspaceId,
        replyId,
      );
      return { data: reply, version };
    },
    { isEmpty: () => false, invalidatedBy: repliesService.subscribe },
  );
}
// F5's store, one per reply in the workspace's registry (F5 §5): the reply with its version as the ETag for If-Match.
