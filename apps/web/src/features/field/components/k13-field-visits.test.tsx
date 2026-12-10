import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { accessFor, routeAccess } from "@/lib/navigation";
import { buildMe } from "@/lib/session/mocks/build-me";

import {
  holdReferenceMorning,
  renderVisits,
  resetVisits,
  WS,
} from "../mocks/visits-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };

beforeEach(() => {
  resetVisits();
  holdReferenceMorning();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  resetVisits();
});

async function table(name: string) {
  const region = await screen.findByRole("region", { name }, WAIT);
  return within(within(region).getByRole("table"));
}

describe("K13 · Field visits", () => {
  it("K13 is not found with the flag off", () => {
    const scope = { workspaceId: WS };
    const entry = navEntry("field.visits");
    const make = (release: "mvp" | "v1") =>
      buildMe({ preset: "engineer", workspaceId: WS, release });
    expect(routeAccess(entry, accessFor(make("mvp"), scope))).toBe("missing");
    expect(routeAccess(entry, accessFor(make("v1"), scope))).toBe("allowed");
  });

  it("K13 lists the day's visits by engineer", async () => {
    renderVisits(WS);
    const hamza = await table("Hamza Qureshi");
    for (const time of ["09:30", "11:00", "14:00"]) {
      expect(hamza.getByText(time)).toBeVisible();
    }
    expect(hamza.getByText("Open issue on NR_0412_2")).toBeVisible();
    expect(hamza.getAllByText("Standard test")).toHaveLength(3);
    const omar = await table("Omar Example");
    expect(omar.getByText("Complaint · Station Square")).toBeVisible();
    expect(omar.getByText("0 synced · 1 arriving")).toBeVisible();
    const none = await table("Not assigned");
    expect(none.getByText("Site 0415")).toBeVisible();
    expect(none.getByText("Not assigned")).toBeVisible();
  });

  it("K13 moves between days", async () => {
    const user = userEvent.setup();
    renderVisits(WS);
    await table("Hamza Qureshi");
    const next = screen.getByRole("button", { name: "Next day" });
    expect(next).not.toHaveAttribute("aria-disabled");
    await user.click(screen.getByRole("button", { name: "Previous day" }));
    const hamza = await table("Hamza Qureshi");
    expect(hamza.getByText("Site 0174")).toBeVisible();
    expect(hamza.getByText("1 synced")).toBeVisible();
    expect(hamza.getByText("15:00")).toBeVisible();
  });

  it("K13 opens a synced session", async () => {
    const user = userEvent.setup();
    renderVisits(WS, { search: "?day=2026-11-17" });
    const omar = await table("Omar Example");
    const open = omar.getByRole("button", {
      name: "Show 1 sessions for Site 0227",
    });
    await user.click(open);
    expect(open).toHaveAttribute("aria-expanded", "true");
    const link = await screen.findAllByRole("link", {
      name: /Open the session/,
    });
    expect(link[0]?.getAttribute("href")).toMatch(/field-sessions\/019a9a70/);
    expect(screen.getAllByText("Synced").length).toBeGreaterThan(0);
    const again = omar.getByRole("button", { name: /^Reassign the visit/ });
    expect(again).toHaveAttribute("aria-disabled", "true");
  });

  it("K13 shows an empty day with its way forward", async () => {
    renderVisits(WS, { search: "?day=2026-11-19" });
    expect(
      await screen.findByText("No visits on Thu 19 Nov 2026", {}, WAIT),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Plan a visit" }),
    ).toHaveLength(2);
  });
});
// Unit tests of K13's list (K13 §13, criteria 1 to 3 and 8): the flag, the day by engineer, the days and the sessions.
