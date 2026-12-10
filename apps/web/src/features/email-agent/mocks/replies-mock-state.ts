import { reasonLabelOf } from "@/lib/approvals/mocks/reason-label";
import { now } from "@/lib/clock";
import { getMockControls, variantFor } from "@/lib/mock/controls";
import { playedMockEvents } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type { Reply } from "../schemas/reply-schema";
import { type ReplyFixture, repliesFixtures } from "./replies.fixtures";
import { replyFor, replyMember } from "./reply-access";
import { SOUTH_REPLY_ID } from "./reply-analysis";
import { RIVERSIDE_REPLY_ID } from "./reply-others";
import { REPLY_SOURCE } from "./reply-problems";
import { REGULATOR_REPLY_ID } from "./reply-regulator";
import { rejectedAt, sentAt } from "./reply-states";
import { VARIANT_FIXTURES } from "./variants";

const BY_ID: Readonly<Record<string, ReplyFixture>> = {
  [REGULATOR_REPLY_ID]: "regulatorDesk",
  [RIVERSIDE_REPLY_ID]: "complaintRiverside",
  [SOUTH_REPLY_ID]: "southRegionSent",
};

const DECIDED = "approval.decided";

const mock = {
  key: "",
  seen: 0,
  replies: new Map<string, Reply>(),
  refused: new Set<string>(),
};

function fixtureFor(replyId: string): Reply | null {
  const name = BY_ID[replyId];
  if (!name) return null;
  const forced = VARIANT_FIXTURES[variantFor(REPLY_SOURCE) ?? ""];
  return { ...repliesFixtures[forced ?? name], id: replyId };
}

function held(replyId: string): Reply | null {
  const reply = mock.replies.get(replyId) ?? fixtureFor(replyId);
  return reply && structuredClone(reply);
}

function decide(approvalId: string | null, verdict: string | null) {
  const [decision, reason] = (verdict ?? "").split(":");
  if (decision !== "approved" && decision !== "rejected") return;
  const at = new Date(now()).toISOString();
  for (const id of Object.keys(BY_ID)) {
    const reply = held(id);
    const { approval } = reply ?? {};
    if (!reply || approval?.id !== approvalId) continue;
    if (approval.status !== "pending") continue;
    const rejected = decision === "rejected";
    mock.replies.set(
      id,
      rejected
        ? rejectedAt(reply, at, reasonLabelOf(reply.kind, reason ?? "other"))
        : sentAt(reply, at),
    );
  }
}

function clear() {
  mock.replies.clear();
  mock.refused.clear();
}

function sync() {
  const events = playedMockEvents(DECIDED);
  const key = `${variantFor(REPLY_SOURCE) ?? ""}|${getMockControls().release}`;
  if (key !== mock.key) {
    if (mock.key) mock.seen = events.length;
    mock.key = key;
    clear();
  }
  for (const { resource_id, version } of events.slice(mock.seen)) {
    decide(resource_id, version);
  }
  mock.seen = events.length;
}

export function mockReply(workspaceId: string, replyId: string): Reply | null {
  const member = replyMember(workspaceId);
  sync();
  const reply = workspaceId === NORTH.id ? held(replyId) : null;
  if (!reply) return null;
  const external = reply.kind === "external_reply";
  if (external && !member.flagOn("external_sends")) return null;
  return replyFor(reply, member, mock.refused);
}

export function mockReplyByApproval(
  workspaceId: string,
  approvalId: string,
): Reply | null {
  const replies = Object.keys(BY_ID).map((id) => mockReply(workspaceId, id));
  return replies.find((each) => each?.approval?.id === approvalId) ?? null;
}

export function changeMockReply(
  replyId: string,
  change: (reply: Reply) => Reply,
) {
  const reply = held(replyId);
  if (reply) mock.replies.set(replyId, change(reply));
}

export function refuseMockReply(approvalId: string) {
  mock.refused.add(approvalId);
}

export function resetMockReplies() {
  mock.key = "";
  mock.seen = playedMockEvents(DECIDED).length;
  clear();
}
// Mock only: North's replies as F5 reads them, by ID or forced by the variant, kept after edits and decisions, E7's decisions included.
