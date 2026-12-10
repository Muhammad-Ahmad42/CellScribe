import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  renderInPage,
  settled,
  testAnalysesWords,
  WS,
} from "../mocks/analyses-test-kit";
import { HomeBody } from "./home-body";
import { LoadLine } from "./load-line";
import { OpenTodaysReport } from "./open-todays-report";

const words = testAnalysesWords();
const CARDS = "the cards";
const body = (
  <HomeBody workspaceId={WS} words={words} access={testAccessWords()}>
    {CARDS}
  </HomeBody>
);
const header = (
  <>
    <LoadLine workspaceId={WS} words={words.line} zone={words.run} />
    <OpenTodaysReport
      workspaceId={WS}
      words={words.openReport}
      noAccess="No access in {workspace}"
    />
  </>
);

async function reasonOn(name: string) {
  await userEvent.hover(screen.getByRole("button", { name }));
  return screen.findByRole("tooltip", {}, { timeout: 3000 });
}

describe("D1's header line and body", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("D1 header greets and dates in the workspace zone: the line names its zone in its tooltip", async () => {
    renderInPage(header);
    const line = await screen.findByText(/data for 17 Nov arrived at 06:12/);
    expect(line).toHaveTextContent(
      "Wednesday 18 Nov 2026 · data for 17 Nov arrived at 06:12, times in Asia/Riyadh",
    );
    const user = userEvent.setup();
    await user.hover(line);
    await settled();
    await user.unhover(screen.getByText(/data for 17 Nov/));
    await user.hover(screen.getByText(/data for 17 Nov/));
    expect(
      await screen.findByRole("tooltip", {}, { timeout: 3000 }),
    ).toHaveTextContent("Times in Asia/Riyadh (UTC+03:00)");
  });

  it.each([
    ["earlier", "Today's data hasn't arrived yet"],
    ["loadFailed", "No analysis has run yet"],
  ])(
    "D1 header greets and dates in the workspace zone: the report is disabled with its reason, %s",
    async (variant, reason) => {
      setMockControls({ variants: { analyses: variant } });
      renderInPage(header);
      await settled();
      const button = screen.getByRole("button", {
        name: "Open today's report",
      });
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(await reasonOn("Open today's report")).toHaveTextContent(reason);
    },
  );

  it("says the load couldn't be read when that is why the report is disabled", async () => {
    setMockControls({ overrides: { analyses: "error" } });
    renderInPage(header);
    await settled();
    expect(await reasonOn("Open today's report")).toHaveTextContent(
      "Couldn't load today's data",
    );
  });

  it("D1 shows partial and stale data: the banner names 3 of 4 files with a link to E4", async () => {
    setMockControls({ scenario: "partial" });
    renderInPage(body);
    expect(
      await screen.findByText(/3 of 4 files loaded for 17 Nov/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open data health" }),
    ).toHaveAttribute(
      "href",
      `/w/${WS}/analyses/loads/019a8c39-5f76-7087-9198-d2a3b4c5d6e7`,
    );
  });

  it("D1 shows partial and stale data: the stale banner names the last arrival", async () => {
    setMockControls({ scenario: "stale" });
    renderInPage(body);
    expect(
      await screen.findByText(/The last file arrived 17 Nov 2026 · 06:12/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Check data sources" }),
    ).toHaveAttribute("href", `/w/${WS}/settings/data-sources`);
  });

  it.each([
    ["workspace_admin", "Open the setup checklist", "/setup"],
    ["engineer", "Upload files", "/analyses/uploads"],
  ])(
    "D1 shows the empty workspace by capability: %s",
    async (rolePreset, label, path) => {
      setMockControls({ scenario: "empty", rolePreset });
      renderInPage(body);
      await screen.findByRole("heading", { name: "No data yet" });
      expect(screen.queryByText(CARDS)).toBeNull();
      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        `/w/${WS}${path}`,
      );
    },
  );

  it("D1 shows the empty workspace by capability: a viewer gets no button", async () => {
    setMockControls({ scenario: "empty", rolePreset: "viewer" });
    renderInPage(body);
    expect(
      await screen.findByText(/once your workspace admin connects data/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
// Tests D1's header line with its zone, the report button's reasons, the data banners, and the empty workspace by capability.
