import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";

import { mailboxesFixtures } from "../mocks/mailboxes.fixtures";
import { mailboxesService } from "./mailboxes-service.http";

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

describe("the live mailboxes service (F1)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("F1 reads the mailboxes from their own path and parses the page", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: mailboxesFixtures.connected,
    }));
    await expect(mailboxesService.listMailboxes(WS)).resolves.toEqual(
      mailboxesFixtures.connected,
    );
    expect(adapter.requests[0]?.url).toBe(`/v1/workspaces/${WS}/mailboxes`);
  });

  it("F1 refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: { data: [{ address: "not-an-address" }], next_cursor: null },
    }));
    await expect(mailboxesService.listMailboxes(WS)).rejects.toMatchObject({
      kind: "defect",
    });
  });
});
// Tests the live mailboxes service of F1: its path, its parse and a broken answer.
