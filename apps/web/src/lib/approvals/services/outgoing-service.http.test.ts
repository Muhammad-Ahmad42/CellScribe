import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  outgoingFixtures,
  REGULATOR_APPROVAL_ID,
} from "../mocks/outgoing.fixtures";
import { outgoingService } from "./outgoing-service.http";

describe("O6's outgoing read over http", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads the approval's message at its path and parses it", async () => {
    adapter = installFakeAdapter(() => ({
      status: 200,
      data: outgoingFixtures.regulatorDesk,
    }));
    await expect(
      outgoingService.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID),
    ).resolves.toEqual(outgoingFixtures.regulatorDesk);
    expect(adapter.requests[0]?.url).toBe(
      `/v1/workspaces/${NORTH.id}/approvals/${REGULATOR_APPROVAL_ID}/outgoing`,
    );
  });

  it("refuses an answer that breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { to: [] } }));
    await expect(
      outgoingService.getOutgoing(NORTH.id, REGULATOR_APPROVAL_ID),
    ).rejects.toMatchObject({ kind: "defect" });
  });
});
// Unit tests of the live outgoing message service: its path and the Zod parse at its edge.
