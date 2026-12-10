import { now } from "@/lib/clock";
import {
  type OfferedApproval,
  offeredMockApproval,
} from "@/lib/approvals/mocks/requested-approvals";
import { variantFor } from "@/lib/mock/controls";

import { CHIP_TYPES, typeShown } from "../lib/approval-types";
import type {
  Approval,
  ApprovalRules,
  ApprovalsSummary,
} from "../schemas/approval-schema";
import { decidableBy, refused, shownTo } from "./approval-access";
import { approvalItem, NORTH_ID } from "./approval-items";
import {
  type ApprovalRulesFixture,
  approvalRulesFixtures,
} from "./approval-rules.fixtures";
import { approvalsFixtures } from "./approvals.fixtures";
import {
  decidedCopy,
  newMockEvents,
  skipMockEvents,
} from "./approvals-mock-follow";
import { mockMembership, mockMembershipKey } from "./approvals-membership";

const SOURCE = "approvals";

const othersItem = ({ detail, ...required }: OfferedApproval) =>
  approvalItem(required, { detail, allowed_actions: [] });

const mock = {
  key: "",
  arrived: [] as Approval[],
  others: [] as Approval[],
  decided: [] as Approval[],
  hashes: new Map<string, string>(),
  refused: new Set<string>(),
};

const WAITING: Readonly<Record<string, Approval[]>> = {
  none: [],
  long: approvalsFixtures.waitingForYouLong,
  approveNotAllowed: approvalsFixtures.approveNotAllowed,
};

function pending(): Approval[] {
  const gone = new Set(mock.decided.map(({ id }) => id));
  const variant = variantFor(SOURCE) ?? "";
  const items = WAITING[variant] ?? approvalsFixtures.waitingForYou;
  const arrived = mock.arrived.filter((item) => !items.includes(item));
  return [...items, ...arrived]
    .filter(({ id }) => !gone.has(id))
    .map((item) => {
      const content_hash = mock.hashes.get(item.id) ?? item.content_hash;
      const held = { ...structuredClone(item), content_hash };
      return mock.refused.has(item.id) ? refused(held) : held;
    });
}

function clear() {
  mock.arrived = [];
  mock.others = [];
  mock.decided = [];
  mock.hashes.clear();
  mock.refused.clear();
}

function follow() {
  for (const { resource_id, version } of newMockEvents("approval.requested")) {
    if (resource_id && version?.startsWith("sha256:")) {
      mock.hashes.set(resource_id, version);
    }
    const asked = approvalsFixtures.waitingForYouLong.find(
      ({ id }) => id === resource_id,
    );
    if (asked) mock.arrived.push(asked);
    const offered = resource_id ? offeredMockApproval(resource_id) : null;
    if (offered && !asked) mock.others.push(othersItem(offered));
  }
  for (const { resource_id, version } of newMockEvents("approval.decided")) {
    const item = pending().find(({ id }) => id === resource_id);
    const member = mockMembership(NORTH_ID);
    const decided = item && decidedCopy(item, version, member);
    if (decided) mock.decided = [decided, ...mock.decided];
  }
}

function open(workspaceId: string) {
  const member = mockMembership(workspaceId);
  const key = `${variantFor(SOURCE) ?? ""}|${mockMembershipKey()}`;
  if (key !== mock.key) {
    if (mock.key) skipMockEvents();
    mock.key = key;
    clear();
  }
  if (workspaceId === NORTH_ID) follow();
  return { member, here: workspaceId === NORTH_ID };
}

export function mockWaitingForYou(workspaceId: string): Approval[] {
  const { member, here } = open(workspaceId);
  if (!here) return [];
  return pending().filter(shownTo(member)).filter(decidableBy(member));
}

export function mockWaitingForOthers(workspaceId: string): Approval[] {
  const { member, here } = open(workspaceId);
  if (!here) return [];
  const items = [...mock.others, ...approvalsFixtures.waitingForOthers];
  return structuredClone(items.filter(shownTo(member)));
}

export function mockDecidedToday(workspaceId: string): Approval[] {
  const { member, here } = open(workspaceId);
  if (!here) return [];
  const decided = [...mock.decided, ...approvalsFixtures.decidedToday];
  return structuredClone(decided.filter(shownTo(member)));
}

export function mockSummary(workspaceId: string): ApprovalsSummary {
  const waiting = mockWaitingForYou(workspaceId);
  const { member } = open(workspaceId);
  const countOf = (type: Approval["subject_type"]) =>
    waiting.filter(({ subject_type }) => subject_type === type).length;
  return {
    checked_at: new Date(now()).toISOString(),
    waiting_for_you: waiting.length,
    waiting_for_others: mockWaitingForOthers(workspaceId).length,
    decided_today: mockDecidedToday(workspaceId).length,
    by_type: CHIP_TYPES.filter((type) => typeShown(type, member.flagOn)).map(
      (subject_type) => ({ subject_type, count: countOf(subject_type) }),
    ),
  };
}

function rulesFixture(): ApprovalRulesFixture {
  const variant = variantFor(SOURCE) ?? "";
  const named = variant.replace(/^rules/, "");
  const key = `${named.charAt(0).toLowerCase()}${named.slice(1)}`;
  return key in approvalRulesFixtures
    ? (key as ApprovalRulesFixture)
    : "northRegion";
}

export function mockRules(workspaceId: string): ApprovalRules {
  const { member } = open(workspaceId);
  const rules = structuredClone(approvalRulesFixtures[rulesFixture()]);
  return {
    ...rules,
    rules: rules.rules.filter(({ subject_type }) =>
      typeShown(subject_type, member.flagOn),
    ),
  };
}

export function recordMockDecision(decided: Approval) {
  mock.decided = [decided, ...mock.decided];
}

export function refuseMockDecision(approvalId: string) {
  mock.refused.add(approvalId);
}

export function resetMockApprovals() {
  mock.key = "";
  clear();
  skipMockEvents();
}
// Mock only: one approvals state for the list, the summary, the rules and the count, by membership and flag, with the decisions made.
