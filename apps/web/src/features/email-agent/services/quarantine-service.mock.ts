import { onMockControlsChanged, runMock } from "@/lib/mock";

import {
  allowKeys,
  allowMockSender,
  mockQuarantineGet,
  mockQuarantineList,
  releaseKeys,
  releaseMockEmail,
  removeKeys,
  removeMockEmail,
  subscribeMockQuarantine,
} from "../mocks/quarantine-mock-state";
import { REPLY_SOURCE as SOURCE } from "../mocks/reply-problems";
import type {
  QuarantineFilters,
  QuarantineService,
} from "./quarantine-service";

export { resetMockQuarantine } from "../mocks/quarantine-mock-state";

const PAGE_SIZE = 50;

function list(workspaceId: string, { cursor, limit }: QuarantineFilters) {
  const rows = mockQuarantineList(workspaceId);
  const from = Number(cursor ?? 0) || 0;
  const to = from + (limit ?? PAGE_SIZE);
  const next_cursor = to < rows.length ? String(to) : null;
  return { data: rows.slice(from, to), total: rows.length, next_cursor };
}

export const quarantineService: QuarantineService = {
  list: (workspaceId, filters) =>
    runMock(SOURCE, () => list(workspaceId, filters), {
      empty: { data: [], total: 0, next_cursor: null },
    }),
  get: (workspaceId, emailId) =>
    runMock(SOURCE, () => mockQuarantineGet(workspaceId, emailId)),
  release: (workspaceId, emailId, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      releaseKeys.run(idempotencyKey, { emailId }, () =>
        releaseMockEmail(workspaceId, emailId),
      ),
    ),
  allowSender: (workspaceId, emailId, { idempotencyKey }) =>
    runMock(SOURCE, () =>
      allowKeys.run(idempotencyKey, { emailId }, () =>
        allowMockSender(workspaceId, emailId),
      ),
    ),
  remove: async (workspaceId, emailId, { idempotencyKey }) => {
    await runMock(SOURCE, () =>
      removeKeys.run(idempotencyKey, { emailId }, () =>
        removeMockEmail(workspaceId, emailId),
      ),
    );
  },
  subscribe: (listener) => {
    const controls = onMockControlsChanged(listener, SOURCE);
    const held = subscribeMockQuarantine(listener);
    return () => {
      controls();
      held();
    };
  },
};
// The mock quarantine service: North's held emails at 50 a page, one held email, and writes that take one off the list.
