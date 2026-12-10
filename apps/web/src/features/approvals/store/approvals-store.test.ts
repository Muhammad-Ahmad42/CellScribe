import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { waitingForYouLong } from "../mocks/approval-long-list";
import type { Approval } from "../schemas/approval-schema";
import { approvalsService } from "../services";
import { showMore } from "./approval-actions";
import {
  createApprovalListStore,
  createMoreStore,
  type ListKey,
} from "./approvals-store";

const KEY: ListKey = { view: "waiting_for_you", type: null, limit: 50 };

const many: Approval[] = Array.from({ length: 260 }, (_, index) => ({
  ...(waitingForYouLong[index % 80] as Approval),
  id: `019a9200-${index.toString(16).padStart(4, "0")}-7000-8000-000000000000`,
}));

function serve() {
  return vi
    .spyOn(approvalsService, "list")
    .mockImplementation(async (_workspaceId, { limit, cursor }) => {
      const start = Number(cursor ?? 0);
      const end = start + limit;
      return {
        checked_at: "2026-11-18T05:40:00Z",
        data: many.slice(start, end),
        next_cursor: end < many.length ? String(end) : null,
      };
    });
}

function stores() {
  const more = createMoreStore(KEY.limit);
  const list = createApprovalListStore(NORTH.id, KEY, more);
  return { more, list };
}

describe("the approvals list store", () => {
  beforeEach(() =>
    setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id }),
  );

  it("refreshes everything shown without asking for more than the contract's 200 at once", async () => {
    const read = serve();
    const { more, list } = stores();
    await list.getState().load();
    for (let page = 0; page < 4; page += 1) {
      await showMore(list, more, NORTH.id, KEY);
    }
    expect(list.getState().resource.data?.items).toHaveLength(250);
    read.mockClear();
    await list.getState().refresh();
    const limits = read.mock.calls.map(([, { limit }]) => limit);
    expect(limits).toEqual([200, 50]);
    const { data } = list.getState().resource;
    expect(data?.items.map(({ id }) => id)).toEqual(
      many.slice(0, 250).map(({ id }) => id),
    );
    expect(data?.nextCursor).toBe("250");
  });

  it("stops at an empty page that still names a cursor", async () => {
    const read = vi.spyOn(approvalsService, "list").mockResolvedValue({
      checked_at: "2026-11-18T05:40:00Z",
      data: [],
      next_cursor: "more",
    });
    const { list } = stores();
    await list.getState().load();
    expect(read).toHaveBeenCalledTimes(1);
    expect(list.getState().resource.status).toBe("empty");
  });
});
// Unit tests of E7's list store: a refresh of a long list pages through the cursors, 200 at most each, and never loops.
