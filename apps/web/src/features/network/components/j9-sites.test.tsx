import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { navEntry } from "@/config/navigation";
import { routeAccess } from "@/lib/navigation";
import { inNorth } from "@/lib/navigation/mocks/nav-test-kit";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";

import {
  renderSites,
  resetSites,
  testSitesWords,
  withSites,
  withSitesScenario,
} from "../mocks/sites-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/settings/sites",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const words = testSitesWords();

const rowOf = async (cellId: number) => {
  await screen.findAllByText("NR_0412_2");
  const row = document.querySelector<HTMLElement>(`tr[data-cell="${cellId}"]`);
  if (!row) throw new Error(`No row for ${cellId}`);
  return within(row);
};

beforeEach(() => withSites());

afterEach(() => {
  cleanup();
  resetSites();
});

describe("J9 Sites and cells", () => {
  it("J9 is not found with the flag off", () => {
    const entry = navEntry("settings.sites");
    expect(entry.flag).toBe("sites_and_cells");
    expect(routeAccess(entry, inNorth(meFixtures.mvpRelease))).toBe("missing");
  });

  it("J9 lists the cells", async () => {
    renderSites();
    const row = await rowOf(4182);
    for (const text of ["0412", "24.7136, 46.6753", "120°", "7 neighbours"]) {
      expect(row.getAllByText(text).length).toBeGreaterThan(0);
    }
    expect(row.getAllByText("Central").length).toBeGreaterThan(0);
    expect(row.getAllByText("North cluster").length).toBeGreaterThan(0);
    expect(screen.getByText("10 cells · 5 sites")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      words.title,
    );
  });

  it("J9 filters through the address", async () => {
    const onUrlUpdate = vi.fn();
    renderSites("?rat=LTE", onUrlUpdate);
    expect(await screen.findByText("2 cells · 1 site")).toBeInTheDocument();
    expect(document.querySelectorAll("tr[data-cell]")).toHaveLength(2);
    const field = screen.getByRole("searchbox", { name: words.search.label });
    await userEvent.setup().type(field, "0233_1");
    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ queryString: "?rat=LTE&q=0233_1" }),
      ),
    );
    expect(await screen.findByText("1 cell · 1 site")).toBeInTheDocument();
  });

  it("J9 tells zero from missing", async () => {
    renderSites();
    const zero = await rowOf(4192);
    expect(zero.getAllByText("No neighbours").length).toBeGreaterThan(0);
    expect(zero.getAllByText(words.values.noAzimuth).length).toBeGreaterThan(0);
    const lte = await rowOf(2332);
    expect(lte.getByText(words.values.noBand)).toBeInTheDocument();
    const place = await rowOf(1101);
    expect(place.getByText(words.values.noCoordinates)).toBeInTheDocument();
  });

  it("J9 explains the disabled actions", async () => {
    withSites({ rolePreset: "manager" });
    renderSites();
    await rowOf(4182);
    const add = screen.getByRole("button", { name: words.import });
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveAccessibleDescription("Needs the Workspace admin role.");
    const correct = screen.getAllByRole("button", {
      name: "Correct NR_0412_2",
    })[0];
    expect(correct).toHaveAttribute("aria-disabled", "true");
    expect(correct).toHaveAccessibleDescription(
      "Needs the Workspace admin role.",
    );
  });

  it("J9 shows its states", async () => {
    withSitesScenario("empty");
    renderSites();
    expect(await screen.findByText(words.empty.title)).toBeInTheDocument();
    cleanup();
    withSitesScenario("default");
    renderSites("?q=zzz");
    expect(
      await screen.findByText("Nothing matches “zzz”"),
    ).toBeInTheDocument();
    cleanup();
    withSitesScenario("partial");
    renderSites();
    expect(
      await screen.findByText("2 cells have no site."),
    ).toBeInTheDocument();
    cleanup();
    withSitesScenario("error");
    renderSites();
    expect(await screen.findByText(words.errorTitle)).toBeInTheDocument();
    cleanup();
    resetSites();
    withSites({ rolePreset: "field_engineer" });
    renderSites();
    const denied = "You can't open this page";
    expect(
      await screen.findByRole("heading", { name: denied }),
    ).toBeInTheDocument();
  });
});
// J9's unit tests (J9 §13): the flag, the list, the address, zero against missing, disabled actions with reasons, and the states.
