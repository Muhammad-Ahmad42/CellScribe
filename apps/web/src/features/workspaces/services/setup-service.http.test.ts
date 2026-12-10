import { afterEach, describe, expect, it } from "vitest";

import { installFakeAdapter } from "@/lib/http/fake-adapter";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { setupHalfway } from "../mocks/setup.fixtures";
import { setupService } from "./setup-service.http";

const PATH = `/v1/workspaces/${NORTH.id}/setup`;

describe("setup service (http)", () => {
  let adapter: ReturnType<typeof installFakeAdapter>;
  afterEach(() => adapter.restore());

  it("reads the setup from its path", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: setupHalfway }));
    await expect(setupService.getSetup(NORTH.id)).resolves.toEqual(
      setupHalfway,
    );
    expect(adapter.requests[0]?.url).toBe(PATH);
  });

  it("skips a step with If-Match", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: setupHalfway }));
    await setupService.updateStep(
      NORTH.id,
      "invite_team",
      { skipped: true },
      { idempotencyKey: "key-1", ifMatch: '"2"' },
    );
    const [request] = adapter.requests;
    expect(request?.method).toBe("patch");
    expect(request?.url).toBe(`${PATH}/steps/invite_team`);
    expect(request?.headers.get("If-Match")).toBe('"2"');
    expect(JSON.parse(String(request?.data))).toEqual({ skipped: true });
  });

  it("raises a defect when the answer breaks the contract", async () => {
    adapter = installFakeAdapter(() => ({ status: 200, data: { steps: [] } }));
    await expect(setupService.getSetup(NORTH.id)).rejects.toMatchObject({
      kind: "defect",
    });
  });

  it("answers a 412 with its status", async () => {
    adapter = installFakeAdapter(() => ({
      status: 412,
      data: { title: "Changed elsewhere" },
    }));
    const write = setupService.updateStep(
      NORTH.id,
      "invite_team",
      { skipped: true },
      { idempotencyKey: "key-1", ifMatch: '"1"' },
    );
    await expect(write).rejects.toMatchObject({ status: 412 });
  });
});
// The live setup service with the fake adapter: its paths, If-Match, the body, the parse and a 412.
