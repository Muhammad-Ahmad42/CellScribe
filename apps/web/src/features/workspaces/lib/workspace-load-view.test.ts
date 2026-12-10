import { describe, expect, it } from "vitest";

import { readMessages } from "@/lib/reads/mocks/page-test-kit";

import {
  loadFixtures,
  northRow,
} from "../mocks/organisation-workspaces.fixtures";
import type { WorkspaceLoadBrief } from "../schemas/organisation-workspaces-schema";
import { organisationWorkspacesWords } from "./organisation-workspaces-words";
import { loadView } from "./workspace-load-view";

const words = organisationWorkspacesWords({
  workspaces: readMessages("settings/workspaces"),
});

const viewOf = (load: WorkspaceLoadBrief) =>
  loadView({ ...northRow, load }, words);

describe("I1 · load Pill", () => {
  it.each([
    [loadFixtures.analysed, "success", "Analysed 06:38"],
    [loadFixtures.analysing, "neutral", "Analysing"],
    [loadFixtures.failed, "critical", "Analysis failed"],
    [loadFixtures.loadFailed, "critical", "Load failed"],
    [loadFixtures.partial, "warning", "3 of 4 files"],
    [loadFixtures.notArrived, "neutral", "No data yet today"],
    [loadFixtures.stale, "warning", "Last data 15 Nov"],
  ])("I1 shows a Pill for every load state: %#", (load, tone, word) => {
    const view = viewOf(load);
    expect(view).toMatchObject({ kind: "pill", tone, word });
  });

  it("I1 names the zone in the Pill's name and tooltip", () => {
    expect(viewOf(loadFixtures.analysed)).toMatchObject({
      name: "Analysed at 06:38, Asia/Riyadh time",
      tip: "Data for 17 Nov · times in Asia/Riyadh",
    });
  });

  it("I1 gives a dash its reason", () => {
    const hidden = loadView(
      { ...northRow, load: null, load_unavailable: "not_member" },
      words,
    );
    expect(hidden).toEqual({
      kind: "dash",
      reason: "Only members see a workspace's load. Add yourself to see it.",
    });
  });
});
// Unit tests of I1's load cell (I1 §8, criterion 3): each state's tone and word, the zone in its name and tooltip, a dash's reason.
