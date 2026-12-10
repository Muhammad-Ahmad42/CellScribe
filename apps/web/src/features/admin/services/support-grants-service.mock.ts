import { runMock } from "@/lib/mock";

import {
  endMock,
  extendMock,
  grantMock,
  mockGrants,
  mockStaff,
  mockWithheld,
  supportReadFailure,
} from "../mocks/support-grants-mock-state";
import { subscribeAdminMock } from "../mocks/service-health-subscribe";
import type { SupportGrantPage } from "../schemas/support-grants-schema";
import type {
  GrantListState,
  SupportGrantsService,
} from "./support-grants-service";

export { resetMockSupportGrants } from "../mocks/support-grants-mock-state";

const SOURCE = "admin";
const PAGE = 10;

function pageOf(state: GrantListState, cursor: string | null) {
  supportReadFailure(cursor);
  const all = mockGrants().filter((each) =>
    state === "active" ? each.state === "active" : each.state !== "active",
  );
  const start = Number(cursor?.replace("offset-", "") ?? 0) || 0;
  const end = state === "active" ? all.length : start + PAGE;
  const page: SupportGrantPage = {
    data: structuredClone(all.slice(start, end)),
    next_cursor: end < all.length ? `offset-${end}` : null,
    withheld_actions: structuredClone(mockWithheld()),
  };
  return page;
}

export const supportGrantsService: SupportGrantsService = {
  list: (_workspaceId, state, cursor) =>
    runMock(SOURCE, () => pageOf(state, cursor)),
  staff: () => runMock(SOURCE, () => structuredClone(mockStaff())),
  grant: (_workspaceId, body, { idempotencyKey }) =>
    runMock(SOURCE, () => grantMock(body, idempotencyKey)),
  extend: (_workspaceId, grantId, hours, { ifMatch }) =>
    runMock(SOURCE, () => extendMock(grantId, hours, ifMatch)),
  end: (_workspaceId, grantId, { ifMatch }) =>
    runMock(SOURCE, () => endMock(grantId, ifMatch)),
  subscribe: subscribeAdminMock,
};
// The mock support service: one mock state behind both lists and the three writes, under the admin scenario and J21's variants.
