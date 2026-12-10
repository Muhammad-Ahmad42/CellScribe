import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { HELD_IDS } from "../mocks/quarantine.fixtures";
import {
  renderQuarantine,
  setQuarantineControls,
} from "../mocks/quarantine-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const cards = async () =>
  (await screen.findAllByRole("article", {}, WAIT)).filter((card) =>
    card.getAttribute("aria-labelledby")?.startsWith("held-label-"),
  );
const aside = () => screen.findByRole("complementary", { name: "Held email" });

describe("F7 · Quarantine", () => {
  beforeEach(() => setQuarantineControls());
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
  });

  it("F7 lists held emails with their reasons", async () => {
    renderQuarantine();
    const list = await cards();
    expect(list).toHaveLength(8);
    expect(list[0]).toHaveTextContent("Lunch on Friday?");
    expect(list[0]).toHaveTextContent("No known email type");
    expect(list[0]).toHaveTextContent("Today 08:22");
    expect(list[2]).toHaveTextContent("Authentication failed");
    expect(list[2]).toHaveTextContent("Sender not on the allowlist");
    expect(list[6]).toHaveTextContent("1 attachment");
    expect(list[6]).toHaveTextContent("The sender isn't on the allowlist.");
    expect(screen.getByText("Held emails · 8")).toBeVisible();
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
  });

  it("F7 shows each gate check as icon and word", async () => {
    renderQuarantine({ search: `?email=${HELD_IDS.payment}` });
    const side = await aside();
    await within(side)
      .findByText("Sender authenticated", {}, WAIT)
      .catch(() => null);
    expect(
      await within(side).findByText("Authentication failed", {}, WAIT),
    ).toBeVisible();
    expect(within(side).getByText("Sender not on the allowlist")).toBeVisible();
    expect(within(side).getByText("No attachments")).toBeVisible();
    expect(within(side).getByText("Within the limits")).toBeVisible();
    expect(
      within(side).getByText("SPF softfail · DKIM none · DMARC fail"),
    ).toBeVisible();
    expect(within(side).getByText(/^Shown as "/)).toHaveTextContent(
      'Shown as "Finance team"',
    );
  });

  it("F7 says what has and has not run on a held email", async () => {
    renderQuarantine({ search: `?email=${HELD_IDS.lunch}` });
    const side = await aside();
    expect(
      await within(side).findByText(
        /Held after sorting: it passed the gate/,
        {},
        WAIT,
      ),
    ).toBeVisible();
    renderQuarantine({ search: `?email=${HELD_IDS.statement}` });
    expect(
      await screen.findByText(
        /Held at the gate, before any model read it/,
        {},
        WAIT,
      ),
    ).toBeVisible();
  });

  it("F7 renders held mail as inert text", async () => {
    const { container } = renderQuarantine({
      search: `?email=${HELD_IDS.payment}`,
    });
    const message = await screen.findByRole(
      "region",
      { name: "Message" },
      WAIT,
    );
    const text = within(message).getByText(/Our bank details changed/);
    expect(text.tagName).toBe("PRE");
    expect(text.textContent).toContain("<script>");
    expect(text.textContent).toContain("\\u202efdp.exe");
    expect(message.querySelector("script, img, a, iframe")).toBeNull();
    expect(container.querySelector("img, iframe")).toBeNull();
    expect(
      within(message).getByText(/Shown as plain text: links don't open/),
    ).toBeVisible();
  });

  it("F7 never opens a held attachment", async () => {
    renderQuarantine({ search: `?email=${HELD_IDS.photos}` });
    const side = await aside();
    const files = await within(side).findByText("site_photos.zip", {}, WAIT);
    expect(files.closest("li")?.querySelector("a, button")).toBeNull();
    expect(within(side).getByText("ZIP · 74.0 MB")).toBeVisible();
    expect(within(side).getByText("Too large")).toBeVisible();
    expect(within(side).getByText("Over the archive limits")).toBeVisible();
  });

  it("F7 refuses to release an infected email", async () => {
    renderQuarantine({ search: `?email=${HELD_IDS.infected}` });
    const side = await aside();
    const release = await within(side).findByRole(
      "button",
      { name: "Release for processing" },
      WAIT,
    );
    expect(release).toHaveAttribute("aria-disabled", "true");
    await userEvent.setup().hover(release);
    expect(
      (
        await screen.findAllByText(
          "CellScribe doesn't release an email with an infected attachment.",
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(
      within(side).getByText(/Infected · Eicar-Test-Signature/),
    ).toBeVisible();
  });

  it("F7 shows held text masked and only to those who may release", async () => {
    renderQuarantine({ search: `?email=${HELD_IDS.statement}` });
    const message = await screen.findByRole(
      "region",
      { name: "Message" },
      WAIT,
    );
    expect(
      await within(message).findByText(/\[name\].*\[phone number\]/, {}, WAIT),
    ).toBeVisible();
  });
});

describe("F7 · Quarantine without release", () => {
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("F7 shows view only and Access denied", async () => {
    setQuarantineControls({ rolePreset: "manager" });
    renderQuarantine({ search: `?email=${HELD_IDS.statement}` });
    expect(await screen.findByText(/View only\./, {}, WAIT)).toBeVisible();
    const side = await aside();
    expect(
      await within(side).findByText(
        "Only people who can release held emails see the message.",
        {},
        WAIT,
      ),
    ).toBeVisible();
    for (const name of [
      "Release for processing",
      "Add the sender to the allowlist",
    ]) {
      const button = within(side).getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
    }
    await waitFor(() =>
      expect(screen.queryByText(/\[phone number\]/)).toBeNull(),
    );
  });
});
// F7 in the unit tests: the list, the checks, the text-only message, the files, the infected refusal and the view-only role.
