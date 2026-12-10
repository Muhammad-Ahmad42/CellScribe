import type { Capability } from "@/config/capabilities";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { type MockMember, mockMember } from "@/lib/session/mocks/mock-member";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type { Reply } from "../schemas/reply-schema";
import { fail } from "./reply-problems";

type Action = Reply["allowed_actions"][number];
type Withheld = Reply["withheld_actions"][number];

const DECIDE: Readonly<Record<Reply["kind"], Capability>> = {
  reply: "approvals.decide.reply",
  complaint_reply: "approvals.decide.complaint_reply",
  external_reply: "approvals.decide.external_reply",
};

export function replyMember(workspaceId: string): MockMember {
  return mockMember(workspaceId) ?? fail("notFound");
}

const needs = (reply: Reply, action: Action): Capability =>
  action === "edit" ? "replies.edit" : DECIDE[reply.kind];

function missing(action: Action, capability: Capability): Withheld {
  const roles = CAPABILITY_GRANTS[capability].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  const reason = `Needs the ${roles.join(" or ")} role.`;
  return { action, code: "missing_capability", reason, required_roles: roles };
}

export function replyFor(
  reply: Reply,
  member: MockMember,
  refused: ReadonlySet<string>,
): Reply {
  const { approval } = reply;
  const denied = approval !== null && refused.has(approval.id);
  const lacks = (action: Action) =>
    !member.can(needs(reply, action)) || (denied && action !== "edit");
  const lacking = reply.allowed_actions.filter(lacks);
  const decides = member.can(DECIDE[reply.kind]) && !denied;
  return {
    ...reply,
    approval: approval && {
      ...approval,
      waiting_for_you: approval.waiting_for_you && decides,
    },
    allowed_actions: reply.allowed_actions.filter((each) => !lacks(each)),
    withheld_actions: [
      ...lacking.map((action) => missing(action, needs(reply, action))),
      ...reply.withheld_actions,
    ],
  };
}
// Mock only: the person's membership of a workspace (not theirs is 404) and a reply as the API answers it to that person's role.
