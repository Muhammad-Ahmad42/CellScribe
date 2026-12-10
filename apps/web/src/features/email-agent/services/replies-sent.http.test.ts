import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { sentRepliesFixtures } from "../mocks/sent-replies.fixtures";
import { repliesService as http } from "./replies-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

describe("F6 · sent replies service (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("F6 reads the list with its filters and the cursor", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [], next_cursor: null, stale: null },
    }));
    await http.listReplies(WS, {
      release: "after_approval",
      kind: ["reply", "complaint_reply"],
      day: "2026-11-18",
      cursor: "50",
      limit: 50,
    });
    const sent = adapter.requests[0];
    expect(sent?.url).toBe(`/v1/workspaces/${WS}/replies`);
    expect(sent?.params).toMatchObject({
      state: "sent",
      release: "after_approval",
      kind: "reply,complaint_reply",
      day: "2026-11-18",
      cursor: "50",
    });
  });

  it("F6 refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { data: 1 } }));
    await expect(http.listReplies(WS, {})).rejects.toMatchObject({
      kind: "defect",
    });
  });

  it("F6 reads the export's file name and row count", async () => {
    const csv = sentRepliesFixtures.exportCsv;
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: new Blob([csv], { type: "text/csv" }),
      headers: {
        "content-disposition":
          'attachment; filename="sent-replies-2026-11-18.csv"',
      },
    }));
    const file = await http.exportReplies(WS, { release: "on_its_own" });
    expect(file.name).toBe("sent-replies-2026-11-18.csv");
    expect(file.rows).toBe(2);
    expect(adapter.requests[0]?.url).toBe(
      `/v1/workspaces/${WS}/replies/export`,
    );
  });

  it("F6 refuses an export answer that is not text/csv", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: new Blob(["<html></html>"], { type: "text/html" }),
      headers: { "content-type": "text/html" },
    }));
    await expect(http.exportReplies(WS, {})).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Unit tests of F6's live reads (F6 AC2, AC6): the list's query and contract check, and the export's file name and row count.
