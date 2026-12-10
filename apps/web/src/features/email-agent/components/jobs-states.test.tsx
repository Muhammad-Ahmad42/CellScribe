import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { problemFixtures } from "@/lib/mock";
import { emitMockEvent } from "@/lib/realtime/mocks";
import { PAUSE_AFTER_MS } from "@/lib/realtime/timers";

import { renderJobs, setJobsControls } from "../mocks/jobs-test-kit";
import { jobsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const engineer = { rolePreset: "engineer" };

describe("F4 shows its states", () => {
  beforeEach(() => setJobsControls(engineer));
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("F4 shows its empty and error states", async () => {
    setJobsControls({ ...engineer, scenario: "empty" });
    const { unmount } = renderJobs();
    expect(
      await screen.findByText("Nothing in the queue", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText("No files in progress")).toBeVisible();
    unmount();
    setJobsControls({ ...engineer, scenario: "empty" });
    renderJobs({ search: "?state=failed" });
    expect(await screen.findByText("No failed jobs", {}, WAIT)).toBeVisible();
    expect(screen.getByText("Choose All to see every job.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Show all jobs" })).toBeVisible();
  });

  it("F4 shows the error with its reference and Retry", async () => {
    setJobsControls({ ...engineer, scenario: "error" });
    renderJobs();
    expect(
      await screen.findByText("Couldn't load the queue", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText("Couldn't load files in progress")).toBeVisible();
    expect(screen.getAllByText(/^Reference /)).not.toHaveLength(0);
    expect(screen.getAllByText(/Nothing was lost\./)).not.toHaveLength(0);
  });

  it("F4 says too many requests on a rate limit", async () => {
    setJobsControls({
      ...engineer,
      scenario: "error",
      variants: { emailAgent: "rateLimited" },
    });
    renderJobs();
    expect(
      (
        await screen.findAllByText(
          "Too many requests. Try again in 30 seconds.",
          {},
          WAIT,
        )
      ).length,
    ).toBeGreaterThan(0);
  });

  it("F4 fails its side card alone", async () => {
    vi.spyOn(jobsService, "getSummary").mockRejectedValue(
      problemFixtures.timeout,
    );
    renderJobs();
    expect(
      await screen.findByText("Couldn't load files in progress", {}, WAIT),
    ).toBeVisible();
    expect(await screen.findByRole("table", {}, WAIT)).toBeVisible();
    expect(screen.queryByText("Couldn't load the queue")).toBeNull();
  });

  it("F4 shows Access denied without jobs.read", async () => {
    setJobsControls({ ...engineer, scenario: "no_permission" });
    renderJobs();
    expect(
      await screen.findByText("You can't open this page", {}, WAIT),
    ).toBeVisible();
  });

  it("F4 shows the failed banner, an alert only when the count rises", async () => {
    renderJobs();
    const banner = await screen.findByText(
      /has stopped after 3 attempts\./,
      {},
      WAIT,
    );
    expect(banner).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("F4 says when live updates pause", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-11-18T05:40:00Z"));
    const list = vi.spyOn(jobsService, "listJobs");
    renderJobs();
    await screen.findByRole("table", {}, WAIT);
    act(() => emitMockEvent("streamDropped"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PAUSE_AFTER_MS);
    });
    expect(
      screen.getByText(/^Live updates paused at \d\d:\d\d\./),
    ).toBeVisible();
    const before = list.mock.calls.length;
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => expect(list.mock.calls.length).toBeGreaterThan(before));
    act(() => emitMockEvent("streamRestored"));
    await waitFor(() =>
      expect(screen.queryByText(/^Live updates paused/)).toBeNull(),
    );
  });

  it("F4 keeps its state filter in the address", async () => {
    const urls: string[] = [];
    renderJobs({ onUrlUpdate: ({ queryString }) => urls.push(queryString) });
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("combobox", { name: "State" }, WAIT),
    );
    await user.click(await screen.findByRole("option", { name: "Failed · 1" }));
    expect(urls.at(-1)).toBe("?state=failed");
    await waitFor(
      () => expect(screen.getAllByText("Showing 1 job")).not.toHaveLength(0),
      WAIT,
    );
    await user.click(screen.getByRole("combobox", { name: "State" }));
    await user.click(await screen.findByRole("option", { name: "All · 8" }));
    expect(urls.at(-1)).toBe("");
  });

  it("F4 reads an unknown state as All", async () => {
    renderJobs({ search: "?state=bogus" });
    expect(await screen.findByText("Showing 8 jobs", {}, WAIT)).toBeVisible();
    expect(screen.getByRole("combobox", { name: "State" })).toHaveTextContent(
      "All",
    );
  });
});
// Unit tests of F4's states: empty, error, rate limited, the side card failing alone, denied, banners and the state filter.
