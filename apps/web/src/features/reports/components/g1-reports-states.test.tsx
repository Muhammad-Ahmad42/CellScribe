import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { holdWithout } from "@/lib/reads/mocks/page-test-kit";

import {
  holdReferenceMorning,
  renderWithUrl,
  testListWords,
  testNewReportWords,
  WS,
} from "../mocks/report-list-test-kit";
import { ReportsPage } from "./reports-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };

function open(search = "") {
  renderWithUrl(
    <ReportsPage
      workspaceId={WS}
      words={testListWords()}
      newWords={testNewReportWords()}
      access={testAccessWords()}
    />,
    { search },
  );
  return { user: userEvent.setup() };
}

const frame = () => screen.findByRole("region", { name: "All reports" }, WAIT);

describe("G1 · Reports states", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("G1 shows its empty and error states", async () => {
    setMockControls({ scenario: "empty" });
    open();
    const empty = within(await frame());
    await empty.findByText("No reports yet", {}, WAIT);
    expect(
      empty.getByRole("button", { name: "Create a report" }),
    ).toBeVisible();
  });

  it("G1 shows its error state with Retry, the header working", async () => {
    setMockControls({ scenario: "error" });
    open();
    const part = within(await frame());
    await part.findByText("Couldn't load the reports", {}, WAIT);
    expect(part.getByText(/Nothing was lost\./)).toBeVisible();
    expect(part.getByRole("button", { name: "Retry" })).toBeEnabled();
    expect(
      screen.getByRole("heading", { level: 1, name: "Reports" }),
    ).toBeVisible();
  });

  it("G1 says when no report matches the filters", async () => {
    open("?state=generating&kind=weekly");
    const part = within(await frame());
    await part.findByText("No reports match these filters", {}, WAIT);
    expect(
      part.getAllByRole("button", { name: "Clear the filters" }).length,
    ).toBeGreaterThan(0);
  });

  it("G1 explains Create a report for a role that cannot create", async () => {
    holdWithout("reports.create");
    open();
    await screen.findByRole("table", {}, WAIT);
    const create = screen.getByRole("button", { name: "Create a report" });
    expect(create).toHaveAttribute("aria-disabled", "true");
    expect(create).toHaveAccessibleDescription(
      "Needs the Engineer, Manager or Workspace admin role.",
    );
    create.focus();
    expect(create).toHaveFocus();
  });

  it("G1 links to schedules, and to compliance packs only in V1", async () => {
    open();
    await screen.findByRole("table", {}, WAIT);
    expect(
      screen.getByRole("link", { name: "Open schedules" }),
    ).toHaveAttribute("href", expect.stringContaining("/schedules"));
    expect(
      screen.getByRole("link", { name: "Open compliance packs" }),
    ).toHaveAttribute("href", expect.stringContaining("/compliance-packs"));
  });

  it("G1 opens a report preview from its title", async () => {
    open();
    const table = await screen.findByRole("table", {}, WAIT);
    expect(
      within(table).getByRole("link", { name: "Daily KPI report · 17 Nov" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/\/reports\/019a8c5a-1b32-7c43-8d54-9e65af7b8c90$/),
    );
  });
});
// Tests of G1 states: empty, error, no match, a role that cannot create, header links and the title link.
