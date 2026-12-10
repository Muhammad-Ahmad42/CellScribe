import { describe, expect, it } from "vitest";

import { accessFor, hrefFor } from "@/lib/navigation";
import type { Me, SessionScope } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { NORTH, ORGANISATION } from "@/lib/session/mocks/mock-directory";

import { type FrameInput, frameModel } from "./frame-model";
import { testFrameWords } from "./frame-test-kit";

const words = testFrameWords();
const fieldEngineer = buildMe({
  preset: "field_engineer",
  workspaceId: NORTH.id,
  release: "v1",
});
const north: SessionScope = { workspaceId: NORTH.id };

function input(
  me: Me,
  pathname: string,
  page: SessionScope | null = north,
  frame: SessionScope | null = north,
): FrameInput {
  const workspace =
    me.workspaces.find(
      (each) =>
        frame && "workspaceId" in frame && each.id === frame.workspaceId,
    ) ?? null;
  return {
    me,
    status: "ready",
    pathname,
    words,
    workspace,
    frameScope: frame,
    frameAccess: accessFor(me, frame),
    pageAccess: accessFor(me, page),
  };
}

const areas = (items: readonly { area: string }[]) =>
  items.map(({ area }) => area);

describe("C1 frame model (C1 §4.1, §10, AC3 to AC6, AC13)", () => {
  it("C1 hides rail items whose flag is off: the MVP rail and its one divider's groups", () => {
    const model = frameModel(
      input(meFixtures.mvpRelease, `/w/${NORTH.id}/approvals`),
    );
    expect(areas(model.items)).toEqual([
      "home",
      "analyses",
      "approvals",
      "emailAgent",
      "reports",
      "settings",
    ]);
    expect(new Set(model.items.map(({ group }) => group))).toEqual(
      new Set(["overview", "work", "foot"]),
    );
  });

  it("C1 marks the current area: Analyses on E6, nothing on an unknown address", () => {
    const results = frameModel(
      input(meFixtures.managerV1, `/w/${NORTH.id}/analyses/run-1`),
    );
    expect(results.items.find(({ current }) => current)?.area).toBe("analyses");
    expect(results.areaLabel).toBe("Analyses");
    const unknown = frameModel(
      input(meFixtures.managerV1, `/w/${NORTH.id}/nowhere`),
    );
    expect(unknown.items.some(({ current }) => current)).toBe(false);
    expect(unknown.areaLabel).toBeNull();
  });

  it("C1 opens an area at its first entry the person may open: a care agent's Email agent is F8", () => {
    const model = frameModel(input(meFixtures.careAgent, `/w/${NORTH.id}`));
    const email = model.items.find(({ area }) => area === "emailAgent");
    expect(email?.href).toBe(
      hrefFor("emailAgent.complaints", { workspaceId: NORTH.id }),
    );
  });

  it("C1 hides rail items the role may not open: no Approvals for a field engineer", () => {
    const model = frameModel(input(fieldEngineer, `/w/${NORTH.id}`));
    expect(areas(model.items)).not.toContain("approvals");
    expect(areas(model.bottomBar)).not.toContain("approvals");
  });

  it("C1 bottom bar keeps the rest in More", () => {
    const model = frameModel(input(meFixtures.mvpRelease, `/w/${NORTH.id}`));
    expect(areas(model.bottomBar)).toEqual(["home", "approvals", "reports"]);
    expect(areas(model.more)).toEqual(["analyses", "emailAgent", "settings"]);
  });

  it("C1 links the logo to the workspace's start route and names the workspace", () => {
    const model = frameModel(input(meFixtures.managerV1, `/w/${NORTH.id}`));
    expect(model.home.href).toBe(`/w/${NORTH.id}`);
    expect(model.switcher).toEqual({ name: NORTH.name });
    expect(model.initials).toBe("MA");
  });

  it("C1 shows Settings as current on organisation pages, in the last workspace's rail (P53)", () => {
    const page: SessionScope = { organisationId: ORGANISATION.id };
    const model = frameModel(
      input(
        meFixtures.orgAdmin,
        `/org/${ORGANISATION.id}/workspaces`,
        page,
        north,
      ),
    );
    expect(model.items.find(({ current }) => current)?.area).toBe("settings");
    expect(model.switcher).toEqual({ name: NORTH.name });
  });

  it("C1 holds Settings only and names the organisation with no membership (P95)", () => {
    const page: SessionScope = { organisationId: ORGANISATION.id };
    const model = frameModel(
      input(
        meFixtures.orgAdminNoMembership,
        `/org/${ORGANISATION.id}/workspaces`,
        page,
        page,
      ),
    );
    expect(areas(model.items)).toEqual(["settings"]);
    expect(model.switcher).toEqual({ name: ORGANISATION.name });
  });

  it("C1 draws nothing but its loading or error form before /v1/me", () => {
    const loading = frameModel({
      ...input(meFixtures.managerV1, `/w/${NORTH.id}`),
      me: null,
      status: "loading",
    });
    expect(loading.status).toBe("loading");
    expect(loading.items).toEqual([]);
    const failed = frameModel({
      ...input(meFixtures.managerV1, `/w/${NORTH.id}`),
      me: null,
      status: "error",
    });
    expect(failed.status).toBe("error");
    expect(failed.switcher).toBeNull();
  });
});
// Unit tests of the frame model: the MVP rail, the current area, first entries, hidden items, the bottom bar and More, P53 and P95.
