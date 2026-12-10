import { type Count } from "@/lib/counts";
import { problemFixtures, runMock } from "@/lib/mock";
import {
  scenarioFor,
  subscribeMockControls,
  variantFor,
} from "@/lib/mock/controls";

import { approvalsFixtures } from "../mocks/approvals.fixtures";
import { decideMockApproval } from "../mocks/approvals-mock-decide";
import { mockMembershipKey } from "../mocks/approvals-membership";
import {
  mockDecidedToday,
  mockSummary,
  mockWaitingForOthers,
  mockWaitingForYou,
} from "../mocks/approvals-mock-state";
import type {
  Approval,
  ApprovalPage,
  ApprovalsSummary,
} from "../schemas/approval-schema";
import type { ApprovalListQuery, ApprovalsService } from "./approvals-service";

export { resetMockApprovals } from "../mocks/approvals-mock-state";

const SOURCE = "approvals";

function countOf(workspaceId: string): Count {
  if (scenarioFor(SOURCE) === "partial") {
    throw structuredClone(problemFixtures.unavailable);
  }
  const variant = variantFor(SOURCE);
  if (variant === "none") return { ...approvalsFixtures.waitingCountNone };
  if (variant === "many") return { ...approvalsFixtures.waitingCountMany };
  return { count: mockWaitingForYou(workspaceId).length };
}

function itemsOf(workspaceId: string, query: ApprovalListQuery): Approval[] {
  const items =
    query.view === "waiting_for_others"
      ? mockWaitingForOthers(workspaceId)
      : query.view === "decided_today"
        ? mockDecidedToday(workspaceId)
        : mockWaitingForYou(workspaceId);
  return query.type
    ? items.filter(({ subject_type }) => subject_type === query.type)
    : items;
}

function pageOf(workspaceId: string, query: ApprovalListQuery): ApprovalPage {
  const items = itemsOf(workspaceId, query);
  const start = Number(query.cursor?.replace("offset-", "") ?? 0) || 0;
  const end = start + query.limit;
  return {
    checked_at: approvalsFixtures.summary.checked_at,
    data: items.slice(start, end),
    next_cursor: end < items.length ? `offset-${end}` : null,
  };
}

function summaryOf(workspaceId: string): ApprovalsSummary {
  const summary = mockSummary(workspaceId);
  if (scenarioFor(SOURCE) !== "empty") return summary;
  return {
    ...summary,
    waiting_for_you: 0,
    waiting_for_others: 0,
    decided_today: 0,
    by_type: summary.by_type.map((each) => ({ ...each, count: 0 })),
  };
}

function snapshot() {
  return `${scenarioFor(SOURCE)}|${variantFor(SOURCE) ?? ""}|${mockMembershipKey()}`;
}

function subscribe(listener: () => void) {
  let last = snapshot();
  return subscribeMockControls(() => {
    const next = snapshot();
    if (next === last) return;
    last = next;
    listener();
  });
}

const EMPTY_PAGE: ApprovalPage = {
  checked_at: approvalsFixtures.summary.checked_at,
  data: [],
  next_cursor: null,
};

export const approvalsService: ApprovalsService = {
  getWaitingCount: (workspaceId) =>
    runMock(SOURCE, () => countOf(workspaceId), {
      empty: approvalsFixtures.waitingCountNone,
    }),
  getSummary: (workspaceId) => runMock(SOURCE, () => summaryOf(workspaceId)),
  list: (workspaceId, query) =>
    runMock(SOURCE, () => pageOf(workspaceId, query), { empty: EMPTY_PAGE }),
  decide: (workspaceId, approvalId, body, options) =>
    runMock(SOURCE, () =>
      decideMockApproval(workspaceId, approvalId, body, options),
    ),
  subscribe,
};
// The mock approvals service: one shared mock state behind the count, the summary, each tab's pages and the decision, under its scenario.
