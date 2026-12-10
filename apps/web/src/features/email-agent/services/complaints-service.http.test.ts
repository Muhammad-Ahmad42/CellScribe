import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { harbour, riverside } from "../mocks/complaints-main";
import { repliesFixtures } from "../mocks/replies.fixtures";
import { listItemOf } from "../mocks/complaints-order";
import { complaintsService } from "./complaints-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}/complaints`;
const page = {
  scope: "assigned",
  total: 1,
  approver_label: "Care lead",
  rule_label: "Complaint replies: the care lead approves",
  data: [listItemOf(harbour)],
  next_cursor: null,
  stale: null,
};

describe("the live complaints service (F8)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("lists complaints with the limit and cursor and parses the page", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    const read = complaintsService.listComplaints(WS, {
      limit: 50,
      cursor: "c",
    });
    await expect(read).resolves.toEqual(page);
    expect(adapter.requests[0]?.url).toBe(BASE);
    expect(adapter.requests[0]?.params).toMatchObject({
      limit: 50,
      cursor: "c",
    });
  });

  it("reads one complaint from its own path, the draft's version as its version", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: harbour }));
    const read = await complaintsService.getComplaint(WS, harbour.id);
    expect(read.version).toBe('"1"');
    expect(read.complaint.label).toBe("Harbour Road, Old Town");
    expect(adapter.requests[0]?.url).toBe(`${BASE}/${harbour.id}`);
  });

  it("edits through F5's PATCH with If-Match, then reads the complaint again", async () => {
    adapter = installFakeAdapter((request) =>
      request.method === "patch"
        ? {
            status: 200,
            data: repliesFixtures.edited,
            headers: { etag: '"2"' },
          }
        : { status: 200, data: riverside },
    );
    const replyId = harbour.draft?.reply_id ?? "";
    await complaintsService.saveDraft(
      WS,
      { complaintId: harbour.id, replyId, body: "New text" },
      { idempotencyKey: "k", ifMatch: '"1"' },
    );
    const [patch, get] = adapter.requests;
    expect(patch?.url).toBe(`/v1/workspaces/${WS}/replies/${replyId}`);
    expect(patch?.headers?.["If-Match"]).toBe('"1"');
    expect(get?.url).toBe(`${BASE}/${harbour.id}`);
  });

  it("sends for approval with the hash and one key, and no If-Match", async () => {
    adapter = installFakeAdapter(() => ({
      status: 201,
      data: riverside.approval,
    }));
    await complaintsService.sendForApproval(WS, harbour.id, "sha256:x", {
      idempotencyKey: "key-1",
    });
    const sent = adapter.requests[0];
    expect(sent?.url).toBe(`${BASE}/${harbour.id}/send-for-approval`);
    expect(sent?.headers?.["Idempotency-Key"]).toBe("key-1");
    expect(sent?.headers?.["If-Match"]).toBeUndefined();
    expect(JSON.parse(String(sent?.data))).toEqual({
      content_hash: "sha256:x",
    });
  });

  it("raises a defect when the complaint breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { id: "x" } }));
    await expect(
      complaintsService.getComplaint(WS, harbour.id),
    ).rejects.toMatchObject({ kind: "defect" });
  });
});
// The live complaints service (F8 §6): the list, one complaint, the edit through F5's PATCH, and the send for approval with its key.
