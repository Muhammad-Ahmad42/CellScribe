import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  completePage,
  renderSetupPage,
  runningCard,
  withSetup,
} from "../mocks/setup-checklist-kit";
import { setupAllDone } from "../mocks/setup.fixtures";
import { setupService } from "../services";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const W = `/w/${NORTH.id}`;
const MISSING = "Couldn't read this part. Try again in a moment.";
const link = (name: string) => screen.findByRole("link", { name });

describe("B7 Setup complete", () => {
  beforeEach(() => withSetup("setupRequiredDone"));

  it("B7 shows the mailbox with its state", async () => {
    renderSetupPage(completePage);
    const card = await runningCard("Mailbox");
    expect(
      card.getByText("kpi-reports@mail.cellscribe.example"),
    ).toBeInTheDocument();
    expect(card.getByText("Connected")).toBeInTheDocument();
    expect(
      card.getByText("Last email 18 Nov 2026 · 08:38"),
    ).toBeInTheDocument();
    expect(card.queryByRole("link")).toBeNull();
  });

  it("B7 says when no email has come yet", async () => {
    withSetup("setupNoEmailYet");
    renderSetupPage(completePage);
    const card = await runningCard("Mailbox");
    expect(card.getByText("No email yet")).toBeInTheDocument();
  });

  it("B7 shows the schedule in plain words", async () => {
    renderSetupPage(completePage);
    const card = await runningCard("Schedule");
    expect(card.getByText("Daily KPI report")).toBeInTheDocument();
    expect(
      card.getByText("Every day at 07:00 · to Optimisation team"),
    ).toBeInTheDocument();
    expect(card.getByText("Excel and PDF")).toBeInTheDocument();
    expect(card.queryByRole("link")).toBeNull();
  });

  it("B7 says how many more schedules there are and opens them", async () => {
    withSetup("setupTwoSchedules");
    renderSetupPage(completePage);
    const card = await runningCard("Schedule");
    expect(card.getByText("and 1 more")).toBeInTheDocument();
    expect(card.getByRole("link", { name: "Open schedules" })).toHaveAttribute(
      "href",
      `${W}/settings/schedules`,
    );
  });

  it("B7 names the workspace time zone beside the first report time", async () => {
    renderSetupPage(completePage);
    const card = await runningCard("First report");
    expect(card.getByText(/^Thu 19 Nov 2026 · 07:00/)).toHaveTextContent(
      "Thu 19 Nov 2026 · 07:00 Asia/Riyadh time",
    );
    expect(
      card.getByText("Goes out once that day's KPI file arrives."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Here is what now runs in North region. Times are in Asia/Riyadh.",
      ),
    ).toBeInTheDocument();
  });

  it("B7 says there is no schedule yet", async () => {
    withSetup("setupNoSchedule");
    renderSetupPage(completePage);
    const schedule = await runningCard("Schedule");
    expect(schedule.getByText("No schedule yet")).toBeInTheDocument();
    expect(
      schedule.getByRole("link", { name: "Open schedules" }),
    ).toBeInTheDocument();
    const report = await runningCard("First report");
    expect(report.getByText("—")).toBeInTheDocument();
    expect(report.getByText("No schedule yet")).toBeInTheDocument();
  });

  it("B7 shows the open optional steps", async () => {
    const { unmount } = renderSetupPage(completePage);
    expect(
      await screen.findByText("2 optional steps are open."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You can finish them from the checklist at any time."),
    ).toBeInTheDocument();
    expect(await link("Back to the checklist")).toHaveAttribute(
      "href",
      `${W}/setup`,
    );
    unmount();
    withSetup("setupAllDone");
    renderSetupPage(completePage);
    await runningCard("Mailbox");
    expect(screen.queryByText(/optional step/)).toBeNull();
    expect(screen.queryByText("Back to the checklist")).toBeNull();
    expect(await link("Go to Home")).toHaveAttribute("href", W);
  });

  it("B7 says one optional step is open", async () => {
    const [first, ...rest] = setupAllDone.steps.toReversed();
    if (!first) throw new Error("The fixture has steps.");
    vi.spyOn(setupService, "getSetup").mockResolvedValue({
      ...setupAllDone,
      steps: [...rest.toReversed(), { ...first, state: "to_do" }],
    });
    renderSetupPage(completePage);
    expect(
      await screen.findByText("1 optional step is open."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You can finish it from the checklist at any time."),
    ).toBeInTheDocument();
  });

  it("B7 leads its title with the checklist crumb", async () => {
    renderSetupPage(completePage);
    const crumbs = within(
      await screen.findByRole("navigation", { name: "Breadcrumb" }),
    );
    expect(
      crumbs.getByRole("link", { name: "Setup checklist" }),
    ).toHaveAttribute("href", `${W}/setup`);
    expect(crumbs.getByText("Setup complete")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Setup complete" }),
    ).toBeInTheDocument();
  });

  it("B7 explains a disconnected mailbox", async () => {
    withSetup("setupMailboxDisconnected");
    renderSetupPage(completePage);
    const card = await runningCard("Mailbox");
    const pill = card.getByText("Disconnected");
    expect(pill.querySelector("svg")).not.toBeNull();
    expect(
      card.getByText(
        "Disconnected at 18 Nov 2026 · 07:15. A workspace admin must reconnect it.",
      ),
    ).toBeInTheDocument();
    expect(
      card.getByRole("link", { name: "Open data sources" }),
    ).toHaveAttribute("href", `${W}/settings/data-sources`);
  });

  it("B7 marks a part it could not read", async () => {
    withSetup("setupCompletePartial");
    const { user } = renderSetupPage(completePage);
    const schedule = await runningCard("Schedule");
    expect(schedule.getByText("—")).toBeInTheDocument();
    expect(schedule.getByText(MISSING)).toBeInTheDocument();
    const mailbox = await runningCard("Mailbox");
    expect(mailbox.getByText("Connected")).toBeInTheDocument();
    const report = await runningCard("First report");
    expect(report.getByText(MISSING)).toBeInTheDocument();
    setMockControls({ variants: { workspaces: "setupRequiredDone" } });
    await user.click(schedule.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Daily KPI report")).toBeInTheDocument();
  });

  it("B7 marks a mailbox it could not read", async () => {
    withSetup("setupCompleteNoMailbox");
    renderSetupPage(completePage);
    const mailbox = await runningCard("Mailbox");
    expect(mailbox.getByText(MISSING)).toBeInTheDocument();
    expect(screen.getByText("Daily KPI report")).toBeInTheDocument();
  });

  it("B7 shows the not finished state until the required steps are done", async () => {
    withSetup("setupHalfway");
    renderSetupPage(completePage);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Setup isn't finished",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Some required steps are still open."),
    ).toBeInTheDocument();
    expect(await link("Open the checklist")).toHaveAttribute(
      "href",
      `${W}/setup`,
    );
    expect(screen.queryByText("Setup complete")).toBeNull();
  });

  it("B7 shows the error state and retries", async () => {
    withSetup("timeout", { scenario: "error" });
    const { user } = renderSetupPage(completePage);
    expect(
      await screen.findByText("Couldn't load what's running"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The request timed out. Nothing was lost."),
    ).toBeInTheDocument();
    setMockControls({
      scenario: "default",
      variants: { workspaces: "setupRequiredDone" },
    });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Daily KPI report")).toBeInTheDocument();
  });

  it("B7 shows three cards in skeleton while the setup loads", () => {
    vi.spyOn(setupService, "getSetup").mockReturnValue(new Promise(() => {}));
    const { container } = renderSetupPage(completePage);
    expect(screen.getByText("Loading what's running")).toBeInTheDocument();
    expect(
      container.querySelectorAll(
        '[aria-busy="true"] .p-4, [aria-busy="true"] .py-4',
      ),
    ).toHaveLength(3);
  });
});
// B7's unit tests (AC1 to AC3, AC5, AC7 to AC9): the three cards in words, the optional steps, a missing part, and the page's states.
