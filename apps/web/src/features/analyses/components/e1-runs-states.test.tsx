import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  pageOf,
  renderWithUrl,
  testRunsWords,
  WS,
} from "../mocks/runs-test-kit";
import { runsService } from "../services";
import { RunsPage } from "./runs-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const words = testRunsWords();
const access = testAccessWords();
const WAIT = { timeout: 4000 };

function open(search = "") {
  const urls: string[] = [];
  renderWithUrl(<RunsPage workspaceId={WS} words={words} access={access} />, {
    search,
    onUrlUpdate: ({ queryString }) => urls.push(queryString),
  });
  return { urls, user: userEvent.setup() };
}

const frame = () => screen.findByRole("region", { name: "Runs" }, WAIT);

describe("E1 · Analyses states and filters", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("E1 shows its empty and error states", async () => {
    setMockControls({ scenario: "empty" });
    open();
    const empty = within(await frame());
    await empty.findByText("No analyses yet", {}, WAIT);
    expect(empty.getByText(/^Runs appear when the daily report/)).toBeVisible();
    expect(empty.getByRole("link", { name: "Start analysis" })).toBeVisible();
  });

  it("E1 shows its error state with a reference and Retry, the header working", async () => {
    setMockControls({ scenario: "error" });
    open();
    const part = within(await frame());
    await part.findByText("Couldn't load the analyses", {}, WAIT);
    expect(part.getByText(/Nothing was lost\./)).toBeVisible();
    expect(part.getByText(/^Reference /)).toBeVisible();
    expect(part.getByRole("button", { name: "Retry" })).toBeEnabled();
    expect(
      screen.getByRole("heading", { level: 1, name: "Analyses" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Start analysis" }),
    ).toBeVisible();
  });

  it("E1 says when too many requests were made, and waits to retry", async () => {
    setMockControls({
      scenario: "error",
      variants: { analyses: "rateLimited" },
    });
    open();
    const part = within(await frame());
    await part.findByText(
      /Too many requests\. Try again in \d+ seconds?\./,
      {},
      WAIT,
    );
    expect(part.getByRole("button", { name: "Retry" })).toBeDisabled();
  });

  it("E1 shows Access denied in place without analyses.read", async () => {
    setMockControls({ scenario: "no_permission" });
    open();
    await screen.findByText(access.denied.title, {}, WAIT);
    expect(screen.queryByRole("region", { name: "Runs" })).toBeNull();
  });

  it("E1 keeps its filters in the URL", async () => {
    const { urls, user } = open();
    await frame();
    await user.click(screen.getByRole("combobox", { name: "State" }));
    await user.click(await screen.findByRole("option", { name: "Failed" }));
    await vi.waitFor(() => expect(urls.at(-1)).toBe("?state=failed"), WAIT);
    await user.click(screen.getByRole("button", { name: "How it started" }));
    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "From an email" }),
    );
    await user.click(
      screen.getByRole("menuitemcheckbox", { name: "By hand" }),
    );
    await user.keyboard("{Escape}");
    await vi.waitFor(
      () => expect(urls.at(-1)).toBe("?state=failed&trigger=email,manual"),
      WAIT,
    );
    expect(screen.getByRole("button", { name: "Next day" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Previous day" }));
    await vi.waitFor(
      () =>
        expect(urls.at(-1)).toBe(
          "?state=failed&trigger=email,manual&day=2026-11-17",
        ),
      WAIT,
    );
    await user.click(
      screen.getAllByRole("button", { name: "Clear the filters" })[0]!,
    );
    await vi.waitFor(() => expect(urls.at(-1)).toBe(""), WAIT);
    expect(screen.getByRole("combobox", { name: "State" })).toHaveTextContent(
      "All",
    );
    expect(
      screen.getByRole("button", { name: "How it started" }),
    ).toHaveTextContent("All");
  });

  it("E1 reads its filters from the address", async () => {
    const list = vi.spyOn(runsService, "listRuns");
    open("?state=done&trigger=email,manual&day=2026-11-15");
    await frame();
    expect(list).toHaveBeenCalledWith(
      WS,
      expect.objectContaining({
        state: "done",
        trigger: ["email", "manual"],
        day: "2026-11-15",
      }),
    );
    expect(screen.getByRole("combobox", { name: "State" })).toHaveTextContent(
      "Done",
    );
    expect(
      screen.getByRole("button", { name: "How it started" }),
    ).toHaveTextContent("From an email, By hand");
    expect(
      screen.getByRole("button", { name: "Choose a day, now 15 Nov 2026" }),
    ).toBeVisible();
  });

  it("E1 shows no runs match these filters, and clears them", async () => {
    vi.spyOn(runsService, "listRuns").mockResolvedValue(pageOf([]));
    const { urls, user } = open("?state=failed");
    const part = within(await frame());
    await part.findByText("No runs match these filters", {}, WAIT);
    expect(part.getByText("Try another state, trigger or day.")).toBeVisible();
    await user.click(
      part.getAllByRole("button", { name: "Clear the filters" }).at(-1)!,
    );
    await vi.waitFor(() => expect(urls.at(-1)).toBe(""), WAIT);
  });
});
// Unit tests of E1's empty, error, rate-limited and denied states, and of its filters read from and written to the address.
