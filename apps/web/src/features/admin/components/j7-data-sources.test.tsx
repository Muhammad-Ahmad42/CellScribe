import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  ADDRESS,
  mailboxCard,
  renderJ7,
  setJ7Controls,
  withJ7Controls,
} from "../mocks/data-sources-test-kit";
import { dataSourcesService } from "../services";

const uploadsCard = () =>
  screen.findByRole("article", { name: "Files uploaded in CellScribe" });

describe("J7 · Data sources", () => {
  withJ7Controls();

  it("J7 lists the mailbox and uploads with their state", async () => {
    renderJ7();
    const mailbox = within(await mailboxCard());
    expect(mailbox.getByText("Watched mailbox")).toBeInTheDocument();
    expect(mailbox.getByText("Receiving")).toBeInTheDocument();
    expect(
      mailbox.getByText("Last file 18 Nov 2026 · 06:12"),
    ).toBeInTheDocument();
    expect(
      mailbox.getByText("KPI_NR_17Nov.xlsx · loaded · data health 92 of 100"),
    ).toBeInTheDocument();
    expect(
      mailbox.getByText(
        "Passed · 12 Nov 2026 · 09:40 · 16 of 16 columns mapped",
      ),
    ).toBeInTheDocument();
    expect(mailbox.getByText("06:00")).toBeInTheDocument();
    expect(
      mailbox.getByText(/Mail from senders not on the allowlist/),
    ).toBeInTheDocument();
    const uploads = within(await uploadsCard());
    expect(uploads.getByText("Ready")).toBeInTheDocument();
    expect(
      uploads.getByText(
        "KPI_NR_16Nov.xlsx · by Muhammad Aziz · 16 Nov 2026 · 06:12 · loaded",
      ),
    ).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Sources" });
    expect(within(list).getAllByRole("article")[0]).toHaveAccessibleName(
      ADDRESS,
    );
  });

  it.each([
    [
      "sourcesPaused",
      "Paused",
      "Paused by Muhammad Aziz on 18 Nov 2026 · 07:20",
    ],
    [
      "sourcesFailing",
      "Last file failed",
      "KPI_NR_17Nov.xlsx couldn't be read.",
    ],
    ["sourcesDisconnected", "Disconnected", "Disconnected at 05:40."],
  ])("J7 shows each source state: %s", async (variant, pill, line) => {
    setJ7Controls({ variants: { admin: variant } });
    renderJ7();
    const mailbox = within(await mailboxCard());
    expect(mailbox.getByText(pill)).toBeInTheDocument();
    expect(mailbox.getByText(line)).toBeInTheDocument();
  });

  it("J7 shows each source state: late and no file yet", async () => {
    setJ7Controls({ scenario: "empty" });
    renderJ7();
    const mailbox = within(await mailboxCard());
    expect(mailbox.getAllByText("No file yet").length).toBeGreaterThan(1);
    expect(mailbox.getByText(/Connect the OSS\./)).toBeInTheDocument();
    const uploads = within(await uploadsCard());
    expect(
      uploads.getByText("No file has been uploaded yet."),
    ).toBeInTheDocument();
  });

  it("J7 copies the mailbox address", async () => {
    const user = userEvent.setup();
    renderJ7();
    const mailbox = within(await mailboxCard());
    await user.click(mailbox.getByRole("button", { name: "Copy the address" }));
    expect(await screen.findByText("Address copied")).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe(ADDRESS);
  });

  it("J7 tests a source on its last file", async () => {
    const test = vi.spyOn(dataSourcesService, "test");
    const user = userEvent.setup();
    renderJ7();
    const mailbox = within(await mailboxCard());
    await user.click(mailbox.getByRole("button", { name: "Test" }));
    expect(
      await mailbox.findByText("Testing · Checking the file"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Testing Watched mailbox."),
    ).toBeInTheDocument();
    expect(
      await mailbox.findByText(
        "Testing · Checking columns",
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Test passed · Watched mailbox",
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(test).toHaveBeenCalledTimes(1);
    expect(test.mock.calls[0]?.[2].idempotencyKey).toMatch(/.+/);
  });

  it("J7 tests a source on its last file: disabled with no file", async () => {
    setJ7Controls({ scenario: "empty" });
    renderJ7();
    const uploads = within(await uploadsCard());
    const button = uploads.getByRole("button", { name: "Test" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription("Upload a file first");
  });

  it("J7 pauses and resumes the mailbox", async () => {
    const update = vi.spyOn(dataSourcesService, "update");
    const user = userEvent.setup();
    renderJ7();
    const mailbox = within(await mailboxCard());
    await user.click(mailbox.getByRole("button", { name: "Pause" }));
    expect(await screen.findByText("Mailbox paused")).toBeInTheDocument();
    expect(
      await mailbox.findByText("Paused", { selector: "span" }),
    ).toBeInTheDocument();
    expect(update.mock.calls[0]?.[2]).toEqual({ paused: true });
    expect(update.mock.calls[0]?.[3].ifMatch).toBe('"3"');
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByText("Mailbox resumed")).toBeInTheDocument();
    expect(update.mock.calls[1]?.[3].ifMatch).toBe('"4"');
    await waitFor(() =>
      expect(mailbox.getByText("Receiving")).toBeInTheDocument(),
    );
  });
});
// J7's unit tests (J7 §13, AC 1 to 5): the two cards and their states, copy, test with its steps, and pause with Undo.
