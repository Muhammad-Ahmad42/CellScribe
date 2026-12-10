import { act, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { screenEventsFixtures } from "@/lib/realtime/mocks/events.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  checklistPage,
  renderSetupPage,
  setSetupPage,
  stepCard,
  withSetup,
} from "../mocks/setup-checklist-kit";
import { setupService } from "../services";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const ADDRESS = "kpi-reports@mail.cellscribe.example";
const card = () =>
  screen.findByRole("complementary", { name: "Workspace mailbox" });
const copy = () => screen.findByRole("button", { name: "Copy the address" });

describe("B5's side card and states (B5 §8)", () => {
  beforeEach(() => setSetupPage());

  it("B5 shows the mailbox, its zone, the allowlist and the way to its settings", async () => {
    renderSetupPage(checklistPage);
    await copy();
    const side = within(await card());
    for (const text of [
      "CellScribe reads the reports sent here.",
      ADDRESS,
      "Time zone",
      "Asia/Riyadh · UTC+03:00",
      "Local days and report times follow this zone.",
      "Allowlist.",
      "Mail from senders not on the allowlist is held in quarantine.",
    ]) {
      expect(side.getByText(text)).toBeInTheDocument();
    }
    expect(
      side.getByRole("link", { name: "Open email agent settings" }),
    ).toHaveAttribute("href", `/w/${NORTH.id}/settings/email-agent`);
  });

  it("B5 copies the mailbox address", async () => {
    const { user } = renderSetupPage(checklistPage);
    await user.click(await copy());
    expect(await screen.findByText("Address copied")).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe(ADDRESS);
  });

  it("B5 says to select the address when the browser refuses the copy", async () => {
    const { user } = renderSetupPage(checklistPage);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("refused"),
    );
    await user.click(await copy());
    expect(
      await screen.findByText("Couldn't copy. Select the address and copy it."),
    ).toBeInTheDocument();
  });

  it("B5 holds the email agent settings back with the roles that open them", async () => {
    const held = await setupService.getSetup(NORTH.id);
    vi.spyOn(setupService, "getSetup").mockResolvedValue({
      ...held,
      withheld_actions: [
        {
          action: "open_agent_settings",
          code: "missing_capability",
          reason: "Not yours",
          required_roles: ["Reviewer", "Manager"],
        },
      ],
    });
    renderSetupPage(checklistPage);
    const open = await screen.findByRole("button", {
      name: "Open email agent settings",
    });
    expect(open).toHaveAttribute("aria-disabled", "true");
    expect(open).toHaveAccessibleDescription(
      "Needs the Reviewer or Manager role.",
    );
  });

  it("B5 shows six cards in skeleton while the setup loads", async () => {
    let answer: (() => void) | undefined;
    const read = vi.spyOn(setupService, "getSetup");
    const data = await setupService.getSetup(NORTH.id);
    read.mockImplementation(
      () => new Promise((done) => (answer = () => done(data))),
    );
    const { container } = renderSetupPage(checklistPage);
    expect(screen.getByText("Loading the checklist")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Setup checklist" }),
    ).toBeInTheDocument();
    const busy = container.querySelector('[aria-busy="true"]');
    const tiles = busy?.querySelectorAll(".size-icon-tile");
    expect(tiles).toHaveLength(6);
    act(() => answer?.());
    expect(
      (await stepCard("Connect data")).getByText("Done"),
    ).toBeInTheDocument();
  });

  it("B5 shows the error state and retries", async () => {
    withSetup("timeout", { scenario: "error" });
    const { user } = renderSetupPage(checklistPage);
    expect(
      await screen.findByText("Couldn't load the checklist"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The request timed out. Nothing was lost."),
    ).toBeInTheDocument();
    expect(
      within(await card()).getByText("Couldn't load the mailbox"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(1);
    setMockControls({ scenario: "default", variants: {} });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    expect(
      await screen.findByText("North region · 2 of 6 steps done"),
    ).toBeInTheDocument();
    expect(within(await card()).getByText(ADDRESS)).toBeInTheDocument();
  });

  it("B5 shows Access denied in place when the read is refused, with the role it needs", async () => {
    setSetupPage({ scenario: "no_permission" });
    renderSetupPage(checklistPage);
    expect(
      await screen.findByText("You can't open this page"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Opening Setup checklist needs the Workspace admin role in North region.",
      ),
    ).toBeInTheDocument();
  });

  it("B5 reads again on the events of a resource behind a step, keeping what it shows", async () => {
    const read = vi.spyOn(setupService, "getSetup");
    renderSetupPage(checklistPage);
    await stepCard("Connect data");
    expect(read).toHaveBeenCalledTimes(1);
    const { jobProgress } = screenEventsFixtures;
    act(() => {
      if (jobProgress.kind === "event") emitMockLiveEvent(jobProgress.event);
    });
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    expect(
      (await stepCard("Connect data")).getByText("Done"),
    ).toBeInTheDocument();
  });
});
// B5's side card and whole-page states (AC8, AC10): the mailbox and its copy, loading, the error with one Retry, A8, and live events.
