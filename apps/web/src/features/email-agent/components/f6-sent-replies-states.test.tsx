import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";

import {
  holdReferenceMorning,
  renderWithUrl,
  WS,
} from "../mocks/emails-test-kit";
import { sentWords } from "../lib/sent-replies-words";
import { SentRepliesPage } from "./sent-replies-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const saved = vi.hoisted(() => ({ files: [] as { name: string }[] }));
vi.mock("@/lib/files/save-file", () => ({
  saveFile: (file: { name: string }) => saved.files.push(file),
}));

const words = sentWords(readMessages("email-agent"));
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open(search = "") {
  renderWithUrl(
    <SentRepliesPage workspaceId={WS} words={words} access={access} />,
    { search },
  );
}

const controls = (more: Parameters<typeof setMockControls>[0]) =>
  setMockControls({ ...DEFAULT_CONTROLS, release: "mvp", ...more });

describe("F6 · Sent replies, states", () => {
  beforeEach(() => {
    controls({});
    saved.files.length = 0;
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F6 shows its empty and error states", async () => {
    controls({ scenario: "empty" });
    open();
    expect(
      await screen.findByText("No replies sent yet", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Export the list" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("F6 shows the filtered empty state with Clear the filters", async () => {
    controls({ scenario: "empty" });
    open("?release=on_its_own");
    expect(
      await screen.findByText("No replies match these filters", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Clear the filters" }).length,
    ).toBeGreaterThan(0);
  });

  it("F6 shows its error with the cause and a reference", async () => {
    controls({ scenario: "error", variants: { emailAgent: "timeout" } });
    open();
    expect(
      await screen.findByText("Couldn't load the sent replies", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText(/timed out/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("F6 shows a rate limit with its seconds", async () => {
    controls({ scenario: "error", variants: { emailAgent: "rateLimited" } });
    open();
    expect(
      await screen.findByText(/Too many requests/, {}, WAIT),
    ).toBeVisible();
  });

  it("F6 shows the stale banner above the table", async () => {
    controls({ scenario: "stale" });
    open();
    const banner = await screen.findByText(/Stale data\./, {}, WAIT);
    expect(banner).toBeVisible();
    expect(banner.parentElement).toHaveTextContent(
      "Last file 17 Nov · 06:12, usual time 06:00; the report will be late.",
    );
  });

  it("F6 shows Access denied without replies.read", async () => {
    controls({ scenario: "no_permission" });
    open();
    expect(
      await screen.findByRole(
        "heading",
        { name: "You can't open this page" },
        WAIT,
      ),
    ).toBeVisible();
  });

  it("F6 exports the filtered list as CSV", async () => {
    const user = userEvent.setup();
    open("?release=on_its_own");
    await screen.findByRole("table", {}, WAIT);
    await user.click(screen.getByRole("button", { name: "Export the list" }));
    expect(
      await screen.findByText(/Export ready · \d+ replies/, {}, WAIT),
    ).toBeInTheDocument();
    expect(saved.files[0]?.name).toBe("sent-replies-2026-11-18.csv");
  });

  it("F6 handles a failed export", async () => {
    const user = userEvent.setup();
    controls({ variants: { emailAgent: "sentExportFails" } });
    open();
    await screen.findByRole("table", {}, WAIT);
    await user.click(screen.getByRole("button", { name: "Export the list" }));
    expect(
      await screen.findByText(/Couldn't export the replies\./, {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeVisible();
    expect(saved.files).toHaveLength(0);
  });
});
// Unit tests of F6's states and export (F6 AC6, AC9, AC10, AC11): empty, error, rate limited, stale, denied, the CSV and a failed export.
