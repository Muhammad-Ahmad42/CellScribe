import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { resetStartedRuns } from "../mocks/started-runs";
import {
  holdReferenceMorning,
  renderWithUrl,
  RUN,
  testProgressWords,
  WS,
} from "../mocks/runs-test-kit";
import { ProgressPage } from "./progress-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testProgressWords();
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open() {
  return renderWithUrl(
    <ProgressPage
      workspaceId={WS}
      runId={RUN}
      page="Analysis progress"
      listLabel="Analyses"
      words={words}
      access={access}
    />,
  );
}

describe("E5 · Analysis progress pages", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, variants: { analyses: "running" } });
    holdReferenceMorning();
  });
  afterEach(() => {
    resetStartedRuns();
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E5 shows a finished run with its results", async () => {
    setMockControls({ variants: {} });
    open();
    const banner = await screen.findByText(
      "Analysis finished at 06:38.",
      {},
      WAIT,
    );
    expect(banner.parentElement).toHaveTextContent("31 issues found.");
    expect(
      screen.getByRole("link", { name: "Open the results" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/${RUN}`);
    expect(
      screen.queryByRole("button", { name: "Cancel analysis" }),
    ).toBeNull();
    expect(screen.getByText("Done", { selector: "span" })).toBeVisible();
  });

  it("E5 names a replaced run's later run", async () => {
    setMockControls({ variants: { analyses: "superseded" } });
    open();
    await screen.findByText("A later run replaced this one.", {}, WAIT);
    expect(
      screen.getByRole("link", { name: "Open the later run" }),
    ).toBeVisible();
  });

  it("E5 shows A9 for a run that does not exist and A8 without analyses.read", async () => {
    setMockControls({ variants: { analyses: "notFound" } });
    const { unmount } = open();
    await screen.findByText(access.notFound.title, {}, WAIT);
    unmount();
    setMockControls({ scenario: "no_permission" });
    open();
    await screen.findByText(access.denied.title, {}, WAIT);
  });

  it("E5 shows its read error in the Steps card, the side card holding dashes", async () => {
    setMockControls({ scenario: "error" });
    open();
    const alert = await screen.findByText(
      "Couldn't load this analysis",
      {},
      WAIT,
    );
    expect(alert).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    const side = screen.getByRole("complementary", { name: "This run" });
    expect(side).toHaveTextContent("Kind—");
  });
});
// Unit tests of E5's page states: finished, replaced, not found, denied and its read error with the side card holding dashes.
