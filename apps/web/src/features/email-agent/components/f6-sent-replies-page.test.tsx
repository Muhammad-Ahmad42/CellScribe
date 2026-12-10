import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  renderWithUrl,
  WS,
} from "../mocks/emails-test-kit";
import { readMessages } from "@/lib/reads/mocks/page-test-kit";
import { sentWords } from "../lib/sent-replies-words";
import { SentRepliesPage } from "./sent-replies-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = sentWords(readMessages("email-agent"));
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open(search = "") {
  const urls: string[] = [];
  renderWithUrl(
    <SentRepliesPage workspaceId={WS} words={words} access={access} />,
    { search, onUrlUpdate: ({ queryString }) => urls.push(queryString) },
  );
  return { urls };
}

const table = () => screen.findByRole("table", {}, WAIT);
const row = async (subject: string) =>
  within(await table())
    .getAllByText(subject)[0]!
    .closest("tr") as HTMLElement;

describe("F6 · Sent replies", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp" });
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F6 lists sent replies with recipients, approver and thread", async () => {
    open();
    const daily = await row("Re: Daily KPI report, North region");
    for (const text of [
      "Routine internal reply",
      "In thread: Daily KPI report, North region",
      "Optimisation team",
      "6 people",
      "Sent on its own",
      "06:41",
    ]) {
      expect(daily).toHaveTextContent(text);
    }
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Sent replies" })).toBeVisible();
    expect(
      within(await table()).getByRole("link", {
        name: "Re: South region analysis request",
      }),
    ).toHaveAttribute("href", expect.stringContaining("from=sent-replies"));
  });

  it("F6 pages through replies with the cursor", async () => {
    const user = userEvent.setup();
    open();
    await table();
    expect(await screen.findByText("Showing 50 replies")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Show more replies" }));
    expect(await screen.findByText("Showing 60 replies")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Show more replies" }),
    ).toBeNull();
  });

  it("F6 shows who released each reply", async () => {
    open();
    const own = await row("Re: Daily KPI report, North region");
    expect(own).toHaveTextContent("Sent on its own: no approval needed");
    const south = await row("Re: South region analysis request");
    expect(south).toHaveTextContent("Approved and sent");
    expect(south).toHaveTextContent("You");
    const complaint = await row("Re: Fwd: Calls drop in the evening");
    expect(complaint).toHaveTextContent("Care lead");
    expect(complaint).toHaveTextContent("Complaint reply");
    const edited = await row("Re: Call drop rate on NR_0412_1, last 3 days");
    expect(edited).toHaveTextContent("Edited and sent");
  });

  it("F6 hides external replies at release MVP", async () => {
    open();
    await table();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Kind of reply" }));
    expect(
      await screen.findByRole("menuitemcheckbox", { name: "Complaint" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: "External" }),
    ).toBeNull();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("Regulator desk")).toBeNull();
  });

  it("F6 writes its filters to the address", async () => {
    const user = userEvent.setup();
    const { urls } = open();
    await table();
    await user.click(screen.getByRole("combobox", { name: "Release" }));
    await user.click(
      await screen.findByRole("option", { name: "After approval" }),
    );
    await user.click(screen.getByRole("button", { name: "Kind of reply" }));
    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "Complaint" }),
    );
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(urls.at(-1)).toContain("release=after_approval");
      expect(urls.at(-1)).toContain("kind=complaint_reply");
    });
    await user.click(screen.getByRole("button", { name: "Clear the filters" }));
    await waitFor(() => expect(urls.at(-1)).toBe(""));
  });

  it("F6 opens from a shared address", async () => {
    open("?release=on_its_own");
    await table();
    expect(screen.getByRole("combobox", { name: "Release" })).toHaveTextContent(
      "On their own",
    );
    expect(screen.queryByText("Re: South region analysis request")).toBeNull();
  });

  it("F6 shows a care agent only their complaints' replies", async () => {
    setMockControls({ rolePreset: "care_agent" });
    open();
    const rows = await table();
    expect(
      within(rows).queryByText("Re: South region analysis request"),
    ).toBeNull();
    expect(
      within(rows).getAllByText("Re: Fwd: Calls drop in the evening").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Kind of reply" })).toBeNull();
    const [first] = within(rows).getAllByRole("button", { name: "Email run" });
    expect(first).toHaveAttribute("aria-disabled", "true");
    await act(async () => undefined);
  });
});
// Unit tests of F6 (F6 AC1, AC2, AC4, AC8, AC11): its rows, paging, release words, filters in the address and the care agent's view.
