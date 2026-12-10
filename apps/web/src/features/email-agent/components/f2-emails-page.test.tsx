import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  pageOf,
  ROWS,
  renderWithUrl,
  settled,
  testEmailsWords,
  WS,
} from "../mocks/emails-test-kit";
import { emailsService } from "../services";
import { resetMockEmails } from "../services/emails-service.mock";
import { EmailsPage } from "./emails-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testEmailsWords();
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open(search = "") {
  const urls: string[] = [];
  renderWithUrl(<EmailsPage workspaceId={WS} words={words} access={access} />, {
    search,
    onUrlUpdate: ({ queryString }) => urls.push(queryString),
  });
  return { urls };
}

const table = () => screen.findByRole("table", {}, WAIT);
const row = async (subject: string) =>
  within(await table())
    .getAllByText(subject)[0]!
    .closest("tr") as HTMLElement;

describe("F2 · Emails", () => {
  beforeEach(() => {
    setMockControls({ ...DEFAULT_CONTROLS, release: "mvp" });
    resetMockEmails();
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F2 lists emails with sender, type, confidence, files and state", async () => {
    open();
    const daily = await row("Daily KPI report, North region");
    for (const text of [
      "06:12",
      "OSS report scheduler",
      "Scheduled KPI report",
      "High · 99%",
      "4 files",
      "Sent",
      "06:41",
    ]) {
      expect(daily).toHaveTextContent(text);
    }
    const first = await row(
      "PSCell change success, North cluster, last 7 days",
    );
    expect(first).toHaveTextContent("08:37");
    expect(first).toHaveTextContent("None");
    expect(first).toHaveTextContent("Processing");
    expect(first).toHaveTextContent("Running tools");
    expect(screen.getByText("Times in Asia/Riyadh · UTC+03:00")).toBeVisible();
    expect(
      screen.getByRole("columnheader", {
        name: "Received, times in Asia/Riyadh",
      }),
    ).toBeVisible();
  });

  it("F2 shows a dash with its reason for a missing confidence", async () => {
    open();
    const held = await row("Account statement");
    expect(held).toHaveTextContent("Unknown");
    expect(held).toHaveTextContent("1 file");
    expect(
      within(held).getByRole("img", {
        name: "Not classified: held at the gate",
      }),
    ).toBeInTheDocument();
    expect(held).not.toHaveTextContent("0%");
  });

  it("F2 names a sender with its name and address and an unnamed one by its address", async () => {
    open();
    const named = await row("Daily KPI report, North region");
    expect(named).toHaveTextContent(
      "OSS report scheduler, prs-scheduler@operator.example",
    );
    const held = await row("Account statement");
    expect(held).toHaveTextContent("billing@unknown-sender.example");
  });

  it("F2 pages through emails with the cursor", async () => {
    const list = vi
      .spyOn(emailsService, "listEmails")
      .mockResolvedValueOnce(pageOf(ROWS.slice(0, 50), { next_cursor: "c1" }))
      .mockResolvedValueOnce(pageOf(ROWS.slice(50)));
    const user = userEvent.setup();
    open();
    await table();
    expect(screen.getByText("Showing 50 emails")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Show more emails" }));
    await waitFor(() =>
      expect(screen.getByText("Showing 60 emails")).toBeVisible(),
    );
    expect(list).toHaveBeenLastCalledWith(
      WS,
      expect.objectContaining({ cursor: "c1" }),
    );
    expect(
      screen.queryByRole("button", { name: "Show more emails" }),
    ).toBeNull();
  });

  it("F2 shows its empty and error states: no email yet", async () => {
    vi.spyOn(emailsService, "listEmails").mockResolvedValue(pageOf([]));
    open();
    expect(await screen.findByText("No emails yet", {}, WAIT)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open data sources" }),
    ).toBeInTheDocument();
  });

  it("F2 shows its empty and error states: the filters match nothing", async () => {
    vi.spyOn(emailsService, "listEmails").mockResolvedValue(pageOf([]));
    const { urls } = open("?state=failed");
    expect(
      await screen.findByText("No emails match these filters", {}, WAIT),
    ).toBeVisible();
    await userEvent
      .setup()
      .click(screen.getAllByRole("button", { name: "Clear the filters" })[0]!);
    await waitFor(() => expect(urls.at(-1)).toBe(""));
  });

  it("F2 shows its empty and error states: the list fails", async () => {
    vi.spyOn(emailsService, "listEmails").mockRejectedValueOnce(
      Object.assign(new Error("x"), {}),
    );
    open();
    await act(async () => {
      await settled();
    });
    expect(
      await screen.findByText("Couldn't load the emails", {}, WAIT),
    ).toBeVisible();
  });
});
// Unit tests of F2's emails list: rows, dashes, senders, paging with the cursor, and its empty and error states.
