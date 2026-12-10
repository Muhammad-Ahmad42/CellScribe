import { describe, expect, it } from "vitest";

import { releaseDefaults } from "@/config/flags";

import { mockStartRoute } from "./mock-start-route";
import { capabilitiesOf } from "./role-presets";

const ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

function startFor(role: "EN" | "FE", release: "mvp" | "v1") {
  const flags = releaseDefaults(release, "workspace");
  return mockStartRoute(ID, capabilitiesOf(role, release, "workspace"), flags);
}

describe("mockStartRoute", () => {
  it("starts at Home when any part of Home is open", () => {
    expect(startFor("EN", "v1")).toBe(`/w/${ID}`);
  });

  it("starts at Field visits when Home is closed and the field flag is on", () => {
    expect(startFor("FE", "v1")).toBe(`/w/${ID}/field-visits`);
  });

  it("falls back to Home when nothing else is open", () => {
    expect(startFor("FE", "mvp")).toBe(`/w/${ID}`);
  });
});
// Mock start_route: Home when a part is open, Field visits for a closed Home with the field flag, else Home.
