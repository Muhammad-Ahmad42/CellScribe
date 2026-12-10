import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { MockControls } from "@/lib/mock/controls";

import {
  resetWorklistTriage,
  testFiltersWords,
  testIssuePreviewWords,
  testWorklistAccess,
  testWorklistPageWords,
} from "../mocks/worklist-page-test-kit";
import {
  renderWorklist,
  setWorklistControls,
  WS,
} from "../mocks/worklist-test-kit";
import { WorklistScreen } from "./worklist-screen";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

function open(controls: Partial<MockControls>, search = "") {
  setWorklistControls({ rolePreset: "engineer", ...controls });
  resetWorklistTriage();
  renderWorklist(
    <WorklistScreen
      workspaceId={WS}
      words={testWorklistPageWords}
      filterWords={testFiltersWords}
      previewWords={testIssuePreviewWords}
      accessWords={testWorklistAccess}
    />,
    { preset: "engineer", search },
  );
}

const variant = (name: string) => ({ variants: { worklist: name } });

describe("D2 shows its states", () => {
  it("D2 shows its states: the quiet day", async () => {
    open({ scenario: "empty" });
    expect(
      await screen.findByText("No issues on 17 Nov 2026", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText("All 956 cells stayed within their normal range."),
    ).toBeVisible();
  });

  it("D2 shows its states: no match", async () => {
    open({}, "?q=zzz");
    expect(
      await screen.findByText("No issues match these filters", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });

  it("D2 shows its states: no analysis", async () => {
    open(variant("worklistNoRun"));
    expect(
      await screen.findByText("No analysis for 17 Nov 2026", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Start analysis" }),
    ).toBeVisible();
  });

  it("D2 shows its states: error", async () => {
    open({ scenario: "error" });
    expect(
      await screen.findByText("Couldn't load the worklist", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText(/Nothing was lost\./)).toBeVisible();
    expect(screen.getAllByRole("button", { name: "Retry" }).length).toBeGreaterThan(0);
  });

  it("D2 shows its states: partial data", async () => {
    open({ scenario: "partial" });
    expect(
      await screen.findByText("Some data is missing for 17 Nov.", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText(/Alarm data · Missing\. 3 of 4 files loaded/),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open data health" }),
    ).toBeVisible();
  });

  it("D2 shows its states: stale", async () => {
    open(variant("worklistStale"));
    expect(await screen.findByText("Stale data.", {}, WAIT)).toBeVisible();
    expect(screen.getByText(/Newer issues may be missing\./)).toBeVisible();
  });

  it("D2 shows its states: changed", async () => {
    open(variant("worklistChanged"));
    expect(
      await screen.findByText(
        /The worklist changed since it loaded\./,
        {},
        WAIT,
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Show the latest" }),
    ).toBeVisible();
  });

  it("D2 shows its states: no permission", async () => {
    open({ scenario: "no_permission" });
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });
});
// D2's state tests: the quiet day, no match, no analysis, error, partial, stale, changed and no permission, each with its copy.
