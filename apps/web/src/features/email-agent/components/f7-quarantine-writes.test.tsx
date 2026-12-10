import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { HELD_IDS } from "../mocks/quarantine.fixtures";
import {
  renderQuarantine,
  setQuarantineControls,
} from "../mocks/quarantine-test-kit";
import { quarantineService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const ADDRESS = "billing@unknown-sender.example";
const choose = `?email=${HELD_IDS.statement}`;
const aside = () => screen.findByRole("complementary", { name: "Held email" });
const cardCount = () =>
  screen
    .getAllByRole("article")
    .filter((card) =>
      card.getAttribute("aria-labelledby")?.startsWith("held-label-"),
    ).length;

async function press(name: string) {
  const side = await aside();
  const button = await within(side).findByRole("button", { name }, WAIT);
  await waitFor(() => expect(button).not.toHaveAttribute("aria-disabled"));
  await userEvent.setup().click(button);
}

describe("F7 · Quarantine writes", () => {
  beforeEach(() => setQuarantineControls());
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
  });

  it("F7 releases a held email", async () => {
    const release = vi.spyOn(quarantineService, "release");
    renderQuarantine({ search: choose });
    await screen.findByText("Held emails · 8", {}, WAIT);
    await press("Release for processing");
    expect(
      await screen.findByText(`Email released · ${ADDRESS}`, {}, WAIT),
    ).toBeInTheDocument();
    expect(release).toHaveBeenCalledTimes(1);
    expect(release.mock.calls[0]?.[2].idempotencyKey).toMatch(
      /^[0-9a-f-]{36}$/,
    );
    await waitFor(() => expect(cardCount()).toBe(7));
    expect(screen.getByText("Held emails · 7")).toBeVisible();
    expect(await screen.findByText("Choose an email")).toBeVisible();
  });

  it("F7 adds the sender to the allowlist", async () => {
    const allow = vi.spyOn(quarantineService, "allowSender");
    renderQuarantine({ search: choose });
    await screen.findByText("Held emails · 8", {}, WAIT);
    await press("Add the sender to the allowlist");
    const ask = await screen.findByRole("alertdialog", {}, WAIT);
    expect(allow).not.toHaveBeenCalled();
    await userEvent
      .setup()
      .click(within(ask).getByRole("button", { name: "Add sender" }));
    expect(
      await screen.findByText(
        `Sender added to the allowlist · ${ADDRESS}`,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(allow).toHaveBeenCalledTimes(1);
    expect(allow.mock.calls[0]).toHaveLength(3);
    expect(
      screen.getByRole("button", { name: "Release this email" }),
    ).toBeInTheDocument();
    expect(cardCount()).toBe(8);
    expect(
      await screen.findByText(/On the allowlist since/, {}, WAIT),
    ).toBeVisible();
  });

  it("F7 withholds Allow sender from an email that failed authentication", async () => {
    renderQuarantine({ search: `?email=${HELD_IDS.payment}` });
    await screen.findByText("Held emails · 8", {}, WAIT);
    const side = await aside();
    const allow = await within(side).findByRole(
      "button",
      { name: "Add the sender to the allowlist" },
      WAIT,
    );
    expect(allow).toHaveAttribute("aria-disabled", "true");
    expect(allow).toHaveAccessibleDescription(
      "This email failed authentication, so its sender can't be trusted.",
    );
  });

  it("F7 deletes a held email after confirming", async () => {
    const remove = vi.spyOn(quarantineService, "remove");
    renderQuarantine({ search: choose });
    await screen.findByText("Held emails · 8", {}, WAIT);
    await press(`Delete the email from ${ADDRESS}`);
    const dialog = await screen.findByRole("alertdialog", {}, WAIT);
    expect(within(dialog).getByText("Delete this email?")).toBeInTheDocument();
    expect(remove).not.toHaveBeenCalled();
    await userEvent
      .setup()
      .click(within(dialog).getByRole("button", { name: "Keep the email" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(remove).not.toHaveBeenCalled();
    await press(`Delete the email from ${ADDRESS}`);
    const again = await screen.findByRole("alertdialog", {}, WAIT);
    await userEvent
      .setup()
      .click(within(again).getByRole("button", { name: "Delete email" }));
    expect(
      await screen.findByText(`Email deleted · ${ADDRESS}`, {}, WAIT),
    ).toBeInTheDocument();
    expect(remove).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(cardCount()).toBe(7));
  });

  it("F7 handles a failed action", async () => {
    const cases = [
      [
        "quarantineAlreadyHandled",
        "Already handled: someone released or deleted this email. The list is up to date.",
      ],
      ["quarantineForbidden", "You don't have access to release held emails."],
      ["quarantineRateLimited", "Too many requests. Try again in 30 seconds."],
      [
        "quarantineTimeout",
        "Couldn't release the email. The request timed out.",
      ],
    ] as const;
    for (const [variant, message] of cases) {
      setQuarantineControls({ variants: { emailAgent: variant } });
      const { unmount } = renderQuarantine({ search: choose });
      await screen.findByText("Held emails · 8", {}, WAIT);
      await press("Release for processing");
      expect(await screen.findByText(message, {}, WAIT)).toBeInTheDocument();
      unmount();
    }
  });
});

describe("F7 · Quarantine states", () => {
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("F7 shows its empty and error states", async () => {
    setQuarantineControls({ scenario: "empty" });
    const empty = renderQuarantine();
    expect(await screen.findByText("No emails held", {}, WAIT)).toBeVisible();
    expect(screen.queryByRole("complementary")).toBeNull();
    empty.unmount();
    setQuarantineControls({ scenario: "error" });
    renderQuarantine();
    expect(
      await screen.findByText("Couldn't load held emails", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("F7 shows a panel error, not held and not found", async () => {
    setQuarantineControls({ variants: { emailAgent: "quarantineNotFound" } });
    const missing = renderQuarantine({ search: choose });
    expect(await screen.findByText("Email not found", {}, WAIT)).toBeVisible();
    missing.unmount();
    setQuarantineControls({
      variants: { emailAgent: "quarantineReleasedElsewhere" },
    });
    renderQuarantine({ search: choose });
    expect(
      await screen.findByText("This email isn't held any more", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText(/Ali Example released it at/)).toBeVisible();
  });

  it("F7 keeps held content out of titles and reports", async () => {
    const updates: string[] = [];
    const log = vi.spyOn(console, "error");
    renderQuarantine({
      search: choose,
      onUrlUpdate: ({ queryString }) => updates.push(queryString),
    });
    await screen.findByText("Account statement", {}, WAIT).catch(() => null);
    await aside();
    expect(document.title).not.toMatch(/statement|billing/i);
    for (const query of updates)
      expect(query).not.toMatch(/statement|billing/i);
    expect(log).not.toHaveBeenCalled();
  });
});
// F7's writes and states in the unit tests: release, allow-sender and delete, each failed write's toast, and the other states.
