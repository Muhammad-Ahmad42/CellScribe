import { flagNameValues } from "@cellscribe/contracts";
import { describe, expect, it } from "vitest";

import {
  FLAG_NAMES,
  FLAG_REGISTRY,
  flagScope,
  isFlagOnByDefault,
  releaseDefaults,
} from "./flags";

const ORGANISATION_FLAGS = [
  "single_sign_on",
  "self_hosted",
  "plans_and_licence",
];
const V2_FLAGS = [
  "energy_advisor",
  "change_proposals",
  "field_kit",
  "anomaly_detection",
  "white_label",
];

describe("the release flags (06b · Flags, 06 §13)", () => {
  it("lists exactly the contract's FlagName enum, each once in the registry", () => {
    expect([...FLAG_NAMES]).toEqual([...flagNameValues]);
    expect(Object.keys(FLAG_REGISTRY).sort()).toEqual(
      [...flagNameValues].sort(),
    );
  });

  it("gives the three organisation flags their scope and the rest the workspace's", () => {
    const organisation = FLAG_NAMES.filter(
      (name) => flagScope(name) === "organisation",
    );
    expect(organisation).toEqual(ORGANISATION_FLAGS);
  });

  it("puts the five V2 flags in V2 and the others in V1", () => {
    const later = FLAG_NAMES.filter(
      (name) => FLAG_REGISTRY[name].release === "v2",
    );
    expect(later).toEqual(V2_FLAGS);
  });

  it("turns every flag off at MVP", () => {
    expect(Object.values(releaseDefaults("mvp", "workspace"))).not.toContain(
      true,
    );
    expect(Object.values(releaseDefaults("mvp", "organisation"))).not.toContain(
      true,
    );
  });

  it("turns the V1 flags on at V1 and the V2 flags too at V2", () => {
    const atV1 = releaseDefaults("v1", "workspace");
    expect(atV1.web_workspace).toBe(true);
    expect(atV1.white_label).toBe(false);
    const atV2 = releaseDefaults("v2", "workspace");
    expect(Object.values(atV2).every(Boolean)).toBe(true);
    expect(Object.keys(atV2)).toHaveLength(18);
  });

  it("keeps self_hosted off at every release, as an install's own setting", () => {
    expect(isFlagOnByDefault("self_hosted", "v2")).toBe(false);
    expect(releaseDefaults("v1", "organisation")).toEqual({
      single_sign_on: true,
      self_hosted: false,
      plans_and_licence: true,
    });
  });
});
// Config test: the flag list equals the contract's enum, with each flag's scope, release and release-preset default.
