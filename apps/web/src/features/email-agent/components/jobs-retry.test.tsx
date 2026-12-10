import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { renderJobs, setJobsControls } from "../mocks/jobs-test-kit";
import { jobsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const engineer = { rolePreset: "engineer" };
const retryButton = async () => {
  await screen.findByRole("table", {}, WAIT);
  return screen.getAllByRole("button", { name: "Retry Load a file" })[0]!;
};

function variant(name: string) {
  setMockControls({
    ...DEFAULT_CONTROLS,
    ...engineer,
    workspaceId: undefined,
    variants: { emailAgent: name },
  } as never);
}

describe("F4 retries a failed job", () => {
  beforeEach(() => setJobsControls(engineer));
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
  });

  it("F4 retries a failed job", async () => {
    const send = vi.spyOn(jobsService, "retryJob");
    renderJobs();
    await userEvent.setup().click(await retryButton());
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1), WAIT);
    expect(send.mock.calls[0]?.[2].idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    expect(
      await screen.findByText("Retry queued · Load a file"),
    ).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: "State" }));
    expect(
      await screen.findByRole("option", { name: "Failed · 0" }, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("option", { name: "Waiting · 5" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("button", { name: "Retry Load a file" }),
    ).toBeNull();
    expect(screen.queryByText(/have stopped after 3 attempts/)).toBeNull();
  });

  it("F4 moves focus to the row's label after a retry", async () => {
    renderJobs();
    await userEvent.setup().click(await retryButton());
    await waitFor(
      () => expect(document.getElementById("job-row-label-1838")).toHaveFocus(),
      WAIT,
    );
  });
});

describe("F4 handles a failed retry", () => {
  beforeEach(() => setJobsControls(engineer));
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
  });

  it.each([
    [
      "jobsRetryNotFailed",
      "Load a file is no longer failed. The list is up to date.",
    ],
    ["jobsRetryGone", "Load a file no longer exists. The list is up to date."],
    ["jobsRetryForbidden", "You don't have access to retry jobs."],
    ["jobsRetryRateLimited", "Too many requests. Try again in 30 seconds."],
    ["jobsRetryTimeout", "Couldn't retry Load a file. The request timed out."],
  ])("F4 shows the toast of %s", async (name, message) => {
    renderJobs();
    const button = await retryButton();
    setMockControls({ variants: { emailAgent: name } });
    await userEvent.setup().click(button);
    const toasts = await screen.findByRole(
      "region",
      { name: /Messages/ },
      WAIT,
    );
    expect(await within(toasts).findByText(message)).toBeInTheDocument();
  });

  it("F4 sends the same key when it tries again", async () => {
    const send = vi.spyOn(jobsService, "retryJob");
    renderJobs();
    const button = await retryButton();
    setMockControls({ variants: { emailAgent: "jobsRetryTimeout" } });
    const user = userEvent.setup();
    await user.click(button);
    await user.click(
      await screen.findByRole("button", { name: "Try again" }, WAIT),
    );
    setMockControls({ variants: {} });
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2), WAIT);
    expect(send.mock.calls[1]?.[2].idempotencyKey).toBe(
      send.mock.calls[0]?.[2].idempotencyKey,
    );
  });
});

describe("F4 for a role that cannot retry", () => {
  afterEach(() => setMockControls(DEFAULT_CONTROLS));

  it("F4 says View only and leaves Retry out of the rows", async () => {
    setJobsControls({ rolePreset: "viewer" });
    renderJobs();
    await screen.findByRole("table", {}, WAIT);
    await screen.findAllByText(
      "Stopped after 3 attempts. Reference 7f3a91c2.",
      {},
      WAIT,
    );
    expect(screen.getByText("View only.")).toBeVisible();
    expect(screen.queryAllByRole("button", { name: /^Retry / })).toHaveLength(
      0,
    );
  });

  it("F4 hides Retry when the job's allowed actions lack it", async () => {
    setJobsControls(engineer);
    variant("jobsRetryNotAllowed");
    renderJobs();
    await screen.findByRole("table", {}, WAIT);
    expect(
      screen.getAllByText("Stopped after 3 attempts. Reference 7f3a91c2."),
    ).not.toHaveLength(0);
    expect(screen.queryAllByRole("button", { name: /^Retry / })).toHaveLength(
      0,
    );
  });
});
// Unit tests of F4's retry: one request per press, the toast of each failure, the same key on Try again, and Retry for a role that cannot.
