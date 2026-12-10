import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  approvalsScreen,
  meFor,
  renderApprovals,
  setApprovalControls,
} from "../mocks/approvals-test-kit";
import { approvalsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/approvals",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const tab = (name: RegExp) => screen.findByRole("tab", { name }, WAIT);

const typeSelect = () =>
  screen.findByRole("combobox", { name: "Filter by type" }, WAIT);

async function pickType(
  user: ReturnType<typeof userEvent.setup>,
  name: RegExp,
) {
  await user.click(await typeSelect());
  await user.click(await screen.findByRole("option", { name }, WAIT));
}

function opened(search: string) {
  const urls: string[] = [];
  renderApprovals(approvalsScreen, {
    search,
    onUrlUpdate: ({ queryString }) => urls.push(queryString),
  });
  const last = (wanted: string) =>
    vi.waitFor(() => expect(urls.at(-1)).toBe(wanted), WAIT);
  return { user: userEvent.setup(), last };
}

describe("E7 keeps its tab and type in the URL", () => {
  beforeEach(() => setApprovalControls());

  it.each([
    ["waiting-for-others", /^Waiting for others,/],
    ["decided-today", /^Decided today,/],
  ])("opens the tab a shared link names: %s", async (value, name) => {
    opened(`?tab=${value}`);
    expect(await tab(name)).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("table", {}, WAIT)).toBeInTheDocument();
  });

  it("opens the type a shared link names", async () => {
    opened("?type=note");
    expect(await typeSelect()).toHaveTextContent("Notes · 1");
    expect(await screen.findAllByRole("article", {}, WAIT)).toHaveLength(1);
  });

  it("writes the type and the tab, a tab change dropping the type", async () => {
    const { user, last } = opened("");
    await pickType(user, /^Notes/);
    await last("?type=note");
    expect(await typeSelect()).toHaveTextContent("Notes · 1");
    await user.click(await tab(/^Decided today,/));
    await last("?tab=decided-today");
    await user.click(await tab(/^Waiting for you,/));
    await last("");
    expect(await typeSelect()).toHaveTextContent("All types");
  });

  it("keeps a type whose chip the API adds", async () => {
    vi.spyOn(approvalsService, "getSummary").mockResolvedValue({
      checked_at: "2026-11-18T05:40:00Z",
      waiting_for_you: 3,
      waiting_for_others: 4,
      decided_today: 4,
      by_type: [{ subject_type: "report", count: 0 }],
    });
    const { user, last } = opened("");
    await pickType(user, /^Reports/);
    await last("?type=report");
    expect(await typeSelect()).toHaveTextContent("Reports · 0");
    expect(
      await screen.findByText("No reports wait for you", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("falls back to the default for an unknown tab and type", async () => {
    opened("?tab=bogus&type=nothing");
    expect(await tab(/^Waiting for you,\s?3$/)).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(await screen.findAllByRole("article", {}, WAIT)).toHaveLength(3);
  });

  it("falls back to all types for a type the release does not have", async () => {
    const controls = { release: "mvp" as const };
    setApprovalControls(controls);
    renderApprovals(approvalsScreen, {
      me: meFor(controls),
      search: "?type=external_reply",
    });
    expect(await typeSelect()).toHaveTextContent("All types");
    expect(await screen.findAllByRole("article", {}, WAIT)).toHaveLength(1);
  });
});
// Unit tests of E7's URL (E7 AC4): a shared link restores the tab and type, presses write them, unknown and unreleased values are default.
