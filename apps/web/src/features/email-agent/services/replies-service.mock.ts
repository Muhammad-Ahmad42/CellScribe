import { onMockControlsChanged, runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { repliesFixtures } from "../mocks/replies.fixtures";
import { mockReply } from "../mocks/replies-mock-state";
import { decideMockReply, editMockReply } from "../mocks/replies-mock-writes";
import { fail, REPLY_SOURCE as SOURCE } from "../mocks/reply-problems";
import { sentExport, sentPage } from "../mocks/sent-replies-mock";
import type { RepliesService, ReplyRead } from "./replies-service";

export { resetMockReplies } from "../mocks/replies-mock-state";

function read(workspaceId: string, replyId: string): ReplyRead {
  const reply = mockReply(workspaceId, replyId);
  if (!reply) fail("notFound");
  const partial =
    scenarioFor(SOURCE) === "partial"
      ? repliesFixtures.partial.partial
      : reply.partial;
  return { reply: { ...reply, partial }, version: `"${reply.version}"` };
}

export const repliesService: RepliesService = {
  listReplies: (workspaceId, filters) =>
    runMock(SOURCE, () => sentPage(workspaceId, filters), {
      empty: { data: [], next_cursor: null, stale: null },
    }),
  exportReplies: (workspaceId, filters) =>
    runMock(SOURCE, () => sentExport(workspaceId, filters)),
  getReply: (workspaceId, replyId) =>
    runMock(SOURCE, () => read(workspaceId, replyId)),
  updateReply: (workspaceId, replyId, body, options) =>
    runMock(SOURCE, () => {
      const reply = editMockReply(workspaceId, replyId, body, options);
      return { reply, version: `"${reply.version}"` };
    }),
  decide: (workspaceId, approvalId, body, options) =>
    runMock(SOURCE, () =>
      decideMockReply(workspaceId, approvalId, body, options),
    ),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock replies service: a reply, its edit and decision, F6's sent list and its CSV export, under the scenario.
