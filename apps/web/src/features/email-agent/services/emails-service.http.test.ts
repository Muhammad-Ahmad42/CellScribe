import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { emailOf } from "../mocks/emails-detail";
import { emailsFixtures } from "../mocks/emails.fixtures";
import { summaryOf } from "../mocks/emails-summary";
import { emailsService } from "./emails-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const BASE = `/v1/workspaces/${WS}/emails`;
const page = { data: emailsFixtures.list.slice(0, 3), next_cursor: "c1" };

describe("the live emails service (F2, F1, F3)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("lists emails with F2's filters and parses the page", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: page }));
    const filters = {
      type: "complaint",
      state: "waiting",
      day: "2026-11-18",
      limit: 50,
    } as const;
    await expect(emailsService.listEmails(WS, filters)).resolves.toEqual(page);
    expect(adapter.requests[0]?.url).toBe(BASE);
    expect(adapter.requests[0]?.params).toMatchObject(filters);
  });

  it("reads one email from its own path, the ID built as a segment", async () => {
    const item = emailsFixtures.list[0]!;
    adapter = installFakeAdapter(() => ({ status: 200, data: emailOf(item) }));
    await emailsService.getEmail(WS, item.id);
    expect(adapter.requests[0]?.url).toBe(`${BASE}/${item.id}`);
  });

  it("reads a day's summary from its own path", async () => {
    const data = summaryOf(
      emailsFixtures.list,
      "2026-11-18",
      "Asia/Riyadh",
      true,
    );
    adapter = installFakeAdapter(() => ({ status: 200, data }));
    await expect(emailsService.getSummary(WS, "2026-11-18")).resolves.toEqual(
      data,
    );
    expect(adapter.requests[0]?.url).toBe(`${BASE}/summary`);
    expect(adapter.requests[0]?.params).toMatchObject({ day: "2026-11-18" });
  });

  it("refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [{ id: 1 }] },
    }));
    await expect(emailsService.listEmails(WS, {})).rejects.toMatchObject({
      kind: "defect",
    });
  });

  it("builds a hostile ID as one path segment", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: {} }));
    await emailsService.getEmail(WS, "../x?y=1").catch(() => undefined);
    expect(adapter.requests[0]?.url).not.toContain("../");
  });
});
// Unit tests of the live emails service: paths, query, contract parsing and a hostile ID as one segment.
