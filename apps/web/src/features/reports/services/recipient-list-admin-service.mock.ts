import { problemFixtures, runMock } from "@/lib/mock";

import {
  readChange,
  readList,
  readMembers,
  readPage,
} from "../mocks/recipient-list-mock-reads";
import { LISTS_SOURCE, listVariant } from "../mocks/recipient-list-mock-state";
import {
  mockCreate,
  mockDecide,
  mockPropose,
  mockWithdraw,
} from "../mocks/recipient-list-mock-writes";
import type { RecipientListAdminService } from "./recipient-list-admin-service";

const EMPTY = { data: [], next_cursor: null, total: 0, withheld_actions: [] };

function drawerRefusal() {
  if (listVariant() !== "recipientListDrawerFails") return null;
  return Promise.reject(structuredClone(problemFixtures.unavailable));
}

export const recipientListAdminService: RecipientListAdminService = {
  list: (_workspaceId, cursor) =>
    runMock(LISTS_SOURCE, () => readPage(cursor), { empty: EMPTY }),
  get: (_workspaceId, listId) =>
    drawerRefusal() ?? runMock(LISTS_SOURCE, () => readList(listId)),
  members: (_workspaceId, listId, cursor) =>
    drawerRefusal() ?? runMock(LISTS_SOURCE, () => readMembers(listId, cursor)),
  getChange: (_workspaceId, changeId) =>
    runMock(LISTS_SOURCE, () => readChange(changeId)),
  create: (_workspaceId, body, { idempotencyKey }) =>
    runMock(LISTS_SOURCE, () => mockCreate(body, idempotencyKey)),
  proposeChange: (_workspaceId, listId, body, options) =>
    runMock(LISTS_SOURCE, () =>
      mockPropose(listId, body, options.idempotencyKey, options.ifMatch),
    ),
  withdraw: (_workspaceId, changeId) =>
    runMock(LISTS_SOURCE, () => mockWithdraw(changeId)),
  decide: (_workspaceId, approvalId, body) =>
    runMock(LISTS_SOURCE, () => mockDecide(approvalId, body)),
};
// The mock recipient list admin service: J11's reads and writes on the in-memory lists, under the reports scenario and its variants.
