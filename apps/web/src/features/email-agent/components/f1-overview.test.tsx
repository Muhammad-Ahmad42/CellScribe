import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  beforeOverview,
  holdWithout,
  openOverview,
  outcomeCard,
  settled,
} from "../mocks/overview-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };

describe("F1 · Email agent overview", () => {
  beforeEach(() => beforeOverview());
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F1 counts today's emails in the workspace zone", async () => {
    openOverview();
    const page = await settled();
    expect(
      await within(page).findByText(
        "Wednesday 18 Nov 2026 · 10 emails today",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(page).toHaveTextContent(
      "Since 00:00 · times in Asia/Riyadh · UTC+03:00",
    );
  });

  it("F1 shows today's outcomes", async () => {
    openOverview();
    const sent = await outcomeCard("Sent on their own");
    expect(sent.getByText("Routine internal replies")).toBeInTheDocument();
    expect(sent.getByText("Sent on their own today, 2")).toBeInTheDocument();
    const waiting = await outcomeCard("Waiting for approval");
    expect(waiting.getByText("Oldest since 07:40")).toBeInTheDocument();
    const held = await outcomeCard("Quarantined");
    expect(held.getByText("No tools ran on it")).toBeInTheDocument();
    const failed = await outcomeCard("Failed");
    expect(failed.getByText("Nothing was sent for it")).toBeInTheDocument();
  });

  it("F1 opens the list behind each outcome", async () => {
    openOverview();
    const link = async (label: string, name: string) =>
      (await outcomeCard(label)).getByRole("link", { name });
    const day = "day=2026-11-18";
    const sent = await link("Sent on their own", "Open sent replies, 2 today");
    expect(sent).toHaveAttribute(
      "href",
      expect.stringContaining(`release=on_its_own&${day}`),
    );
    const waiting = await link(
      "Waiting for approval",
      "Open waiting emails, 1 today",
    );
    expect(waiting).toHaveAttribute(
      "href",
      expect.stringContaining(`state=waiting&${day}`),
    );
    const held = await link("Quarantined", "Open quarantine, 1 today");
    expect(held).toHaveAttribute(
      "href",
      expect.stringContaining("/email-agent/quarantine"),
    );
    const failed = await link("Failed", "Open failed emails, 1 today");
    expect(failed).toHaveAttribute(
      "href",
      expect.stringContaining(`state=failed&${day}`),
    );
  });

  it("F1 lists the seven types with their rules and opens a type", async () => {
    openOverview();
    const table = await screen.findByRole(
      "table",
      { name: "Emails today by type" },
      WAIT,
    );
    expect(within(table).getAllByRole("row")).toHaveLength(8);
    const analysis = within(table).getByRole("link", {
      name: "Analysis request, 4 emails today",
    });
    expect(analysis).toHaveAttribute(
      "href",
      expect.stringContaining("type=analysis_request&day=2026-11-18"),
    );
    expect(table).toHaveTextContent(
      "Replies on its own to the approved internal list",
    );
    expect(table).toHaveTextContent(
      "Holds it in quarantine; the workspace admin decides",
    );
  });

  it("F1 shows the mailbox state", async () => {
    openOverview();
    const card = within(
      await screen.findByRole("region", { name: "Mailbox and agent" }, WAIT),
    );
    expect(await card.findByText("Connected", {}, WAIT)).toBeInTheDocument();
    expect(
      card.getByText("kpi-reports@mail.cellscribe.example"),
    ).toBeInTheDocument();
    expect(card.getByText("08:37, Asia/Riyadh time")).toBeInTheDocument();
  });

  it("F1 shows the agent level and links to its settings", async () => {
    openOverview();
    const card = within(
      await screen.findByRole("region", { name: "Mailbox and agent" }, WAIT),
    );
    expect(
      await card.findByText("Advise", { selector: "span" }, WAIT),
    ).toBeInTheDocument();
    expect(
      card.getByText(/routine internal replies go out on their own/),
    ).toBeInTheDocument();
    expect(
      card.getByRole("link", { name: "Open email agent settings" }),
    ).toHaveAttribute("href", expect.stringContaining("/settings/email-agent"));
  });

  it("F1 shows only what the person may open", async () => {
    holdWithout("sources.read");
    openOverview();
    const card = within(
      await screen.findByRole("region", { name: "Mailbox and agent" }, WAIT),
    );
    await outcomeCard("Failed");
    expect(card.queryByText("Mailbox")).not.toBeInTheDocument();
    expect(
      card.queryByRole("link", { name: "Open data sources" }),
    ).not.toBeInTheDocument();
    expect(
      card.getByRole("link", { name: "Open email agent settings" }),
    ).toBeInTheDocument();
  });

  it("F1 hides a link whose capability is missing", async () => {
    holdWithout("quarantine.read");
    openOverview();
    const held = await outcomeCard("Quarantined");
    expect(held.queryByRole("link")).not.toBeInTheDocument();
    const pages = within(
      await screen.findByRole("region", { name: "Email agent pages" }, WAIT),
    );
    expect(
      pages.queryByRole("link", { name: "Quarantine" }),
    ).not.toBeInTheDocument();
    expect(
      pages.getByRole("link", { name: "Sent replies" }),
    ).toBeInTheDocument();
  });
});
// F1's default view (F1 AC1 to AC8): the day line, outcomes with their links, types, mailbox, agent level and permissions.
