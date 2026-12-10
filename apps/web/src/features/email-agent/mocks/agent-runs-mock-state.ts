import { variantFor } from "@/lib/mock/controls";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { type MockMember, mockMember } from "@/lib/session/mocks/mock-member";
import { CAPABILITY_GRANTS } from "@/lib/session/mocks/capability-grants";
import { ROLE_DISPLAY } from "@/lib/session/mocks/role-presets";

import type {
  AgentRun,
  AgentRunRerunAccepted,
} from "../schemas/agent-run-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import type { Reply } from "../schemas/reply-schema";
import { mockEmails } from "./emails-mock-state";
import { mockReply } from "./replies-mock-state";
import { fail, forcedBy, REPLY_SOURCE as SOURCE } from "./reply-problems";
import { SOUTH_REPLY_ID } from "./reply-analysis";
import { RIVERSIDE_REPLY_ID } from "./reply-others";
import { REGULATOR_REPLY_ID } from "./reply-regulator";
import { runOf } from "./run-build";
import { kindOf, OWN, type RunKind } from "./run-forms";
import { attemptRunId, emailOfRun } from "./run-ids";
import { forcedKind, runFlavour } from "./run-variants";
import { VARIANT_FIXTURES } from "./variants";
import { startWalk, walkOf } from "./run-walks";

export const DAILY_EMAIL_ID = "019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01";
const REPLY_IDS = [REGULATOR_REPLY_ID, RIVERSIDE_REPLY_ID, SOUTH_REPLY_ID];
const LATER = 90_000;
const answers = createMockIdempotency<AgentRunRerunAccepted>();

function replyOf(workspaceId: string, item: EmailListItem): Reply | null {
  const own = REPLY_IDS.map((id) => mockReply(workspaceId, id)).find(
    (reply) => reply?.email_id === item.id,
  );
  if (own) return own;
  const forced =
    (variantFor(SOURCE) ?? "") in VARIANT_FIXTURES &&
    item.id === DAILY_EMAIL_ID;
  const held = forced ? mockReply(workspaceId, SOUTH_REPLY_ID) : null;
  return held && { ...held, email_id: item.id };
}

function rerunAccess(member: MockMember): {
  allowed: boolean;
  withheld: AgentRun["withheld_actions"];
} {
  if (member.can("agent_runs.rerun")) return { allowed: true, withheld: [] };
  const roles = CAPABILITY_GRANTS["agent_runs.rerun"].roles.map(
    (code) => ROLE_DISPLAY[code],
  );
  const reason = `Needs the ${roles.join(" or ")} role.`;
  const withheld = [
    {
      action: "rerun",
      code: "missing_capability" as const,
      reason,
      required_roles: roles,
    },
  ];
  return { allowed: false, withheld };
}

function itemOf(workspaceId: string, runId: string): EmailListItem {
  const member = mockMember(workspaceId);
  if (!member || workspaceId !== NORTH.id) fail("notFound");
  if (!member.can("agent_runs.read")) fail("decisionForbidden");
  const emailId = emailOfRun(runId);
  const item = mockEmails(workspaceId).find(({ id }) => id === emailId);
  if (!item || item.state === "quarantined") fail("notFound");
  return item;
}

function walkRun(item: EmailListItem, member: MockMember, reply: Reply | null) {
  const walk = walkOf(item.id);
  if (!walk) return null;
  const done = walk.finishedAt !== null;
  const input = {
    item,
    reply,
    kind: done ? ("own" as const) : ("processing" as const),
    attempt: walk.attempt,
    startedAt: walk.startedAt,
    endsAt: walk.finishedAt ?? walk.startedAt,
    openKey: OWN[walk.position] ?? "classifying",
    rerun: rerunAccess(member),
  };
  return runOf(input);
}

export function mockRun(workspaceId: string, runId: string): AgentRun {
  const item = itemOf(workspaceId, runId);
  const member = mockMember(workspaceId) ?? fail("notFound");
  const reply = replyOf(workspaceId, item);
  if (item.state === "processing" && !walkOf(item.id) && !runFlavour().kind) {
    startWalk(item.id, 1);
  }
  const walked = walkRun(item, member, reply);
  if (walked) return walked;
  const kind: RunKind = forcedKind(reply) ?? kindOf(item, reply);
  const at = item.state_detail.at ?? waitingEnd(item);
  const openKey = item.state_detail.step ?? "drafting";
  return runOf({
    item,
    reply,
    kind,
    attempt: 1,
    startedAt: item.received_at,
    endsAt: reply?.delivery.sent_at ?? at,
    openKey: openKey === "waiting_for_analysis" ? "running_tools" : openKey,
    rerun: rerunAccess(member),
  });
}

const waitingEnd = (item: EmailListItem) =>
  new Date(Date.parse(item.received_at) + LATER).toISOString();

export function rerunMockRun(
  workspaceId: string,
  runId: string,
  idempotencyKey: string,
): AgentRunRerunAccepted {
  const forced = forcedBy([
    "decisionAlreadyDecided",
    "decisionForbidden",
    "decisionRateLimited",
    "decisionTimeout",
  ]);
  if (forced) fail(forced);
  return answers.run(idempotencyKey, { workspaceId, runId }, () => {
    const run = mockRun(workspaceId, runId);
    if (!run.allowed_actions.includes("rerun")) {
      const member = mockMember(workspaceId);
      fail(
        member?.can("agent_runs.rerun")
          ? "decisionAlreadyDecided"
          : "decisionForbidden",
      );
    }
    const attempt = run.attempt + 1;
    startWalk(run.email_id, attempt);
    const id = attemptRunId(run.email_id, attempt);
    return { run_id: id, attempt, job: { id: "1851" } };
  });
}

export function resetRunAnswers() {
  answers.reset();
}
// Mock only: an email's run attempt by its ID, built from its row, its reply and any variant, kept moving after a run again.
