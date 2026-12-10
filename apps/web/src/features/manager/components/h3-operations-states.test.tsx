import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { accessFor, routeAccess } from "@/lib/navigation";
import { buildMe } from "@/lib/session/mocks/build-me";

import { openOperations, WAIT, WS } from "../mocks/operations-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/manager/operations",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const card = (name: RegExp | string) =>
  screen.findByRole("article", { name }, WAIT);
const link = (name: string) =>
  screen.queryAllByRole("link", { name })[0] ?? null;

describe("H3 · Operations states", () => {
  it("H3 is absent when manager pages are off", () => {
    const off = buildMe({ preset: "manager", workspaceId: WS, release: "mvp" });
    const on = buildMe({ preset: "manager", workspaceId: WS, release: "v1" });
    const entry = navEntry("manager.operations");
    expect(routeAccess(entry, accessFor(off, { workspaceId: WS }))).toBe(
      "missing",
    );
    expect(routeAccess(entry, accessFor(on, { workspaceId: WS }))).toBe(
      "allowed",
    );
  });

  it("H3 links to emails, replies, reports and each type", async () => {
    openOperations();
    await card(/Emails handled/);
    expect(link("Open emails")).toHaveAttribute(
      "href",
      expect.stringMatching(/\/email-agent\/emails$/),
    );
    expect(link("Open sent replies")).toBeVisible();
    expect(link("Open reports")).toBeVisible();
    expect(link("Analysis request, 46 emails")).toHaveAttribute(
      "href",
      expect.stringMatching(/\/emails\?type=analysis_request$/),
    );
  });

  it("H3 hides links without permission", async () => {
    openOperations({
      without: ["threads.read", "replies.read", "reports.read"],
    });
    await card(/Emails handled/);
    expect(link("Open emails")).toBeNull();
    expect(link("Open sent replies")).toBeNull();
    expect(link("Open reports")).toBeNull();
    expect(screen.getAllByText("Analysis request").length).toBeGreaterThan(0);
    expect(link("Analysis request, 46 emails")).toBeNull();
  });

  it("H3 shows its data states", async () => {
    const first = openOperations({ scenario: "partial" });
    expect(await screen.findByText("Partial data.", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(
        /3 of 4 files loaded for 17 Nov; the data health may change\./,
      ),
    ).toBeVisible();
    expect(link("Open data health")).toBeVisible();
    first.unmount();
    const second = openOperations({ scenario: "stale" });
    expect(await screen.findByText("Stale data.", {}, WAIT)).toBeVisible();
    expect(
      screen.getByText(/The last file arrived 17 Nov 2026 · 06:12\./),
    ).toBeVisible();
    expect(link("Check data sources")).toBeVisible();
    second.unmount();
    const third = openOperations({ scenario: "empty" });
    expect(
      await screen.findByText("Nothing in this period", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getByText(
        "No emails, reports or data arrived between 4 Nov and 17 Nov.",
      ),
    ).toBeVisible();
    third.unmount();
    openOperations({ variant: "operationsPartialPeriod" });
    expect(await screen.findByText("9 of 14 days", {}, WAIT)).toBeVisible();
    expect(screen.getByText("Not enough data")).toBeVisible();
  });

  it("H3 fails one part alone", async () => {
    openOperations({ variant: "operationsHealthFails" });
    expect(await card(/Emails handled/)).toHaveTextContent("99");
    const failed = await screen.findAllByText(
      "Couldn't load data health",
      {},
      WAIT,
    );
    expect(failed.length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Operations" })).toBeVisible();
  });

  it("H3 shows the whole error with Retry and keeps the control", async () => {
    openOperations({ variant: "operationsFails" });
    expect(
      await screen.findByText("Couldn't load operations", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Period" })).toBeVisible();
  });

  it("H3 asks to wait when rate limited", async () => {
    openOperations({ variant: "operationsRateLimited" });
    expect(
      await screen.findByText(
        /Too many requests\. Try again in \d+ seconds\./,
        {},
        WAIT,
      ),
    ).toBeVisible();
  });

  it("H3 keeps the last period after a failed change", async () => {
    const { urls } = openOperations({ variant: "operationsPeriodFails" });
    expect(await card(/Emails handled/)).toHaveTextContent("99");
    await userEvent.click(screen.getByRole("combobox", { name: "Period" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Last 30 days" }),
    );
    expect(
      await screen.findByText(
        "Couldn't load the last 30 days. Showing the last period.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveTextContent(
      "Last 14 days",
    );
    expect(await card(/Emails handled/)).toHaveTextContent("99");
    expect(urls.at(-1)).toBe("");
  });
});
// H3 unit tests: the flag, the links by capability, each data state, a part failing alone, the whole error and a failed period change.
