import { mockContentHash } from "@/lib/mock";
import type { MockMember } from "@/lib/session/mocks/mock-member";

import type { Reply, ReplyStep } from "../schemas/reply-schema";
import { checkedDraft } from "./reply-number-check";
import { step } from "./reply-states";

const HELD: Reply["withheld_actions"][number] = {
  action: "approve",
  code: "figure_held",
  reason: "A figure doesn't match its source rows.",
  required_roles: [],
};

function stepsOf(reply: Reply, at: string, member: MockMember): ReplyStep[] {
  const { matched, total, mismatches } = reply.draft.number_check;
  const edited = step("edited", "done", at, {
    by_name: member.userName,
    by_you: true,
  });
  const line = total
    ? `${matched} of ${total} figures match the source rows`
    : "No figures in the reply";
  const outcome = mismatches.length ? "failed" : "done";
  const checked = step("checked", outcome, at, { line });
  const kept = reply.steps.filter(
    ({ kind }) => kind !== "edited" && kind !== "checked",
  );
  return kept.flatMap((each) =>
    each.kind === "drafted" ? [each, edited, checked] : [each],
  );
}

export function editedReply(
  reply: Reply,
  text: string,
  at: string,
  member: MockMember,
): Reply {
  const version = reply.version + 1;
  const written_by = {
    kind: "person" as const,
    name: member.userName,
    user_id: member.userId,
  };
  const draft = { ...reply.draft, ...checkedDraft(reply, text), written_by };
  const held = draft.number_check.mismatches.length > 0;
  const allowed = reply.allowed_actions.filter((each) => each !== "approve");
  const next: Reply = {
    ...reply,
    version,
    draft: { ...draft, written_at: at, fallback: null },
    approval: reply.approval && {
      ...reply.approval,
      content_hash: mockContentHash(`${reply.id}-v${version}`),
    },
    allowed_actions: held ? allowed : ["approve", ...allowed],
    withheld_actions: held ? [HELD] : [],
  };
  return { ...next, steps: stepsOf(next, at, member) };
}
// Mock only: a reply after a person's edit: a new version and hash, the number check run again, Approve held while a figure mismatches.
