import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { addMockWorkspace } from "@/lib/session/mocks/mock-created";
import { NORTH, SOUTH } from "@/lib/session/mocks/mock-directory";

import { setSetupPage, withSetup } from "../mocks/setup-checklist-kit";
import { SETUP_FIXTURES } from "../mocks/setup.fixtures";
import { setupSchema } from "../schemas/setup-schema";
import { setupService } from "./setup-service.mock";

const at = (page: string) =>
  window.history.replaceState(null, "", `/w/${NORTH.id}/setup${page}`);
const options = (ifMatch: string | null) => ({
  idempotencyKey: "key-1",
  ifMatch,
});
const skip = (ifMatch: string | null, skipped = true) =>
  setupService.updateStep(
    NORTH.id,
    "invite_team",
    { skipped },
    options(ifMatch),
  );
const read = (workspaceId: string = NORTH.id) =>
  setupService.getSetup(workspaceId);

beforeEach(() => {
  setSetupPage();
  at("");
});
afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  window.history.replaceState(null, "", "/");
});

describe("the setup fixtures (B5 §6, B7 §6)", () => {
  it.each(Object.keys(SETUP_FIXTURES))("%s keeps the contract", (name) => {
    expect(setupSchema.safeParse(SETUP_FIXTURES[name]).error).toBeUndefined();
  });

  it("refuses a weekly schedule that names no weekday", () => {
    const { setupTwoSchedules: two } = SETUP_FIXTURES;
    const schedules = two?.running.schedules?.map((each) => ({
      ...each,
      weekday: null,
    }));
    const broken = { ...two, running: { ...two?.running, schedules } };
    expect(setupSchema.safeParse(broken).success).toBe(false);
  });
});

describe("the mock setup service (B5 §6, B7 §6)", () => {
  it("answers each page's own fixture by scenario", async () => {
    expect((await read()).progress).toEqual({ done: 2, total: 6 });
    setSetupPage({ scenario: "empty" });
    expect((await read()).progress.done).toBe(0);
    setSetupPage({ scenario: "partial" });
    expect((await read()).partial).toEqual(["invite_team"]);
    at("/complete");
    setSetupPage();
    expect((await read()).required_done).toBe(true);
    setSetupPage({ scenario: "empty" });
    expect((await read()).progress.done).toBe(2);
    setSetupPage({ scenario: "partial" });
    expect((await read()).partial).toEqual(["schedules"]);
  });

  it("keeps one setup for both pages once it is read", async () => {
    at("/complete");
    expect((await read()).progress.done).toBe(4);
    at("");
    expect((await read()).progress.done).toBe(4);
  });

  it("starts a workspace B3 created with nothing done and its own mailbox", async () => {
    const { id } = addMockWorkspace(
      { name: "East region", time_zone: "Asia/Riyadh" },
      "east@mail.cellscribe.example",
    );
    const setup = await read(id);
    expect(setup.progress.done).toBe(0);
    expect(setup.running.mailbox?.address).toBe("east@mail.cellscribe.example");
    const targets = setup.steps.flatMap(({ target }) =>
      target ? [target.params.workspaceId] : [],
    );
    expect(new Set(targets)).toEqual(new Set([id]));
  });

  it("withholds a step the role may not open, with the roles that may", async () => {
    setSetupPage({ rolePreset: "workspace_admin" });
    const { steps } = await read();
    const invite = steps.find(({ key }) => key === "invite_team");
    expect(invite?.withheld_actions).toEqual([
      {
        action: "open",
        code: "missing_capability",
        reason: "Organisation admins can do this step",
        required_roles: ["Organisation admin"],
      },
    ]);
    expect(steps[0]?.withheld_actions).toEqual([]);
  });

  it("skips a step, moves the version on, and puts it back", async () => {
    const skipped = await skip('"2"');
    expect(skipped.version).toBe(3);
    expect(skipped.steps[5]).toMatchObject({
      state: "skipped",
      skipped_by: "Layla Haddad",
      allowed_actions: ["unskip"],
    });
    const back = await skip('"3"', false);
    expect(back.steps[5]).toMatchObject({
      state: "to_do",
      skipped_by: null,
      allowed_actions: ["skip"],
    });
    expect((await read()).version).toBe(4);
  });

  it("refuses a stale or missing version, and a step that can't be skipped", async () => {
    await expect(skip('"1"')).rejects.toMatchObject({ status: 412 });
    await expect(skip(null)).rejects.toMatchObject({ status: 412 });
    await expect(skip('"2"', false)).rejects.toMatchObject({ status: 422 });
    const required = setupService.updateStep(
      NORTH.id,
      "schedule",
      { skipped: true },
      options('"2"'),
    );
    await expect(required).rejects.toMatchObject({
      status: 422,
      fields: { skipped: expect.any(Array) },
    });
  });

  it.each([
    ["stepSkipFails", "unavailable"],
    ["stepSkipTimeout", "unavailable"],
    ["stepSkipRateLimited", "rate_limited"],
    ["stepSkipForbidden", "permission"],
  ])("fails a skip as %s says", async (variant, kind) => {
    withSetup(variant);
    await expect(skip('"2"')).rejects.toMatchObject({ kind });
    expect((await read()).version).toBe(2);
  });

  it("answers 404 for a workspace that is not theirs, 403 without settings.manage", async () => {
    await expect(read(SOUTH.id)).rejects.toMatchObject({ kind: "not_found" });
    setSetupPage({ rolePreset: "manager" });
    await expect(read()).rejects.toMatchObject({
      kind: "permission",
      requiredRoles: ["Workspace admin"],
    });
    setSetupPage({ scenario: "no_permission" });
    await expect(read()).rejects.toMatchObject({ kind: "permission" });
  });
});
// The mock setup service: the fixtures against the contract, each page's scenarios, a created workspace, access, skips and refusals.
