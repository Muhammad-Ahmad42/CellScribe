import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import {
  beforeOverview,
  holdWithout,
  openOverview,
  outcomeCard,
  settled,
} from "../mocks/overview-test-kit";
import { emailSummaryService, mailboxesService } from "../services";
import { emailsService } from "../services";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };
const side = () =>
  screen.findByRole("region", { name: "Mailbox and agent" }, WAIT);
const variant = (name: string) =>
  setMockControls({
    ...DEFAULT_CONTROLS,
    release: "mvp",
    variants: { emailAgent: name },
  });

describe("F1 · Email agent overview, states", () => {
  beforeEach(() => beforeOverview());
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F1 shows V1 rules only with their flags", async () => {
    openOverview();
    const table = await screen.findByRole("table", {}, WAIT);
    expect(table).not.toHaveTextContent("Drafts a reply; a manager approves");
    expect(await outcomeCard("Waiting for approval")).toBeTruthy();
  });

  it("F1 shows V1 rules when their flags are on", async () => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "v1" });
    openOverview();
    const table = await screen.findByRole("table", {}, WAIT);
    expect(table).toHaveTextContent("Drafts a reply; a manager approves");
    expect(table).toHaveTextContent(
      "Updates the ticket; a P1 waits for a named approver",
    );
    const waiting = await outcomeCard("Waiting for approval");
    expect(
      waiting.getByText("Waiting for approval today, 3"),
    ).toBeInTheDocument();
  });

  it("F1 shows the Observe and Act with approval levels", async () => {
    variant("overviewObserve");
    openOverview();
    const table = await screen.findByRole("table", {}, WAIT);
    expect(table).toHaveTextContent("Sorts and logs it; sends nothing");
    const card = within(await side());
    expect(
      await card.findByText(
        /sorts and logs each email and sends no replies/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("F1 shows the Act with approval level", async () => {
    variant("overviewActWithApproval");
    openOverview();
    await screen.findByRole("table", {}, WAIT);
    const card = within(await side());
    expect(
      await card.findByText(
        /opens tickets and sends external replies once the named approver agrees/,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(card.getAllByText("Act with approval").length).toBeGreaterThan(0);
  });

  it("F1 shows the mailbox banners", async () => {
    variant("mailboxDisconnected");
    openOverview();
    const alert = await screen.findByRole("alert", {}, WAIT);
    expect(alert).toHaveTextContent(
      "Mailbox disconnected at 05:40. A workspace admin must reconnect it.",
    );
    expect(
      within(alert).getByRole("link", { name: "Open data sources" }),
    ).toBeInTheDocument();
    expect(within(await side()).getByText("Disconnected")).toBeInTheDocument();
  });

  it("F1 shows the paused mailbox", async () => {
    variant("mailboxPaused");
    openOverview();
    const banner = await screen.findByText(/Mailbox paused at 05:40/, {}, WAIT);
    expect(banner.closest("div")).toHaveTextContent(
      "resume it in data sources",
    );
    expect(within(await side()).getByText("Paused")).toBeInTheDocument();
  });

  it("F1 keeps the page working when one read fails", async () => {
    vi.spyOn(emailSummaryService, "getSummary").mockRejectedValue(
      structuredClone(problemFixtures.timeout),
    );
    openOverview();
    const page = await settled();
    expect(
      await within(page).findByText("Couldn't load today's emails", {}, WAIT),
    ).toBeInTheDocument();
    expect(within(page).queryByRole("table")).not.toBeInTheDocument();
    expect(within(await side()).getByText("Connected")).toBeInTheDocument();
  });

  it("F1 fails the mailbox alone", async () => {
    vi.spyOn(mailboxesService, "listMailboxes").mockRejectedValue(
      structuredClone(problemFixtures.timeout),
    );
    openOverview();
    const card = within(await side());
    expect(
      await card.findByText("Couldn't load the mailbox", {}, WAIT),
    ).toBeInTheDocument();
    expect(card.getByText("Advise", { selector: "dd" })).toBeInTheDocument();
    expect(await screen.findByRole("table", {}, WAIT)).toBeInTheDocument();
  });

  it("F1 shows its empty and stale states", async () => {
    variant("overviewNoneToday");
    openOverview();
    expect(
      await screen.findByText(
        "Wednesday 18 Nov 2026 · no email today",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(
      (await outcomeCard("Quarantined")).getByText("None held today"),
    ).toBeInTheDocument();
    expect(
      within(await screen.findByRole("table", {}, WAIT)).getAllByText("0")
        .length,
    ).toBeGreaterThan(6);
  });

  it("F1 shows the empty state when no email ever came", async () => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp", scenario: "empty" });
    openOverview();
    expect(
      await screen.findByText("No emails yet", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/kpi-reports@mail.cellscribe.example appear here/),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Open data sources" }).length,
    ).toBeGreaterThan(0);
  });

  it("F1 shows the stale banner with the stale mark", async () => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp", scenario: "stale" });
    openOverview();
    const banner = await screen.findByText("Stale data.", {}, WAIT);
    expect(banner.closest("div")).toHaveTextContent(
      "Last file 17 Nov 2026 · 06:12, usual time 06:00; the report will be late.",
    );
  });

  it("F1 disables Open data sources without sources.read", async () => {
    holdWithout("sources.read");
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp", scenario: "empty" });
    openOverview();
    expect(
      await screen.findByText(
        "Emails sent to the workspace mailbox appear here as they arrive.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open data sources" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("F1 refreshes on live events", async () => {
    openOverview();
    await outcomeCard("Failed");
    const read = vi.spyOn(emailsService, "getSummary");
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: null,
        version: null,
      }),
    );
    await waitFor(() => expect(read).toHaveBeenCalled(), WAIT);
  });
});
// F1's states (F1 AC5 to AC11): V1 rules, levels, mailbox banners, failed reads, empty and stale days, and live refresh.
