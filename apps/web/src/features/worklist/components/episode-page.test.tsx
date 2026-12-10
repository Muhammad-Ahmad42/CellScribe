import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { EPISODE_214 } from "../mocks/episode.fixtures";
import { findText, renderEpisode, WAIT } from "../mocks/episode-test-kit";
import { setWorklistControls } from "../mocks/worklist-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/episodes",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

const vary = (worklist: string) =>
  setWorklistControls({ variants: { worklist } });

const region = (name: string) => screen.findByRole("region", { name }, WAIT);

describe("D3 Episode", () => {
  beforeEach(() => setWorklistControls());

  it("D3 shows the episode's start, end, cells and KPIs", async () => {
    renderEpisode();
    const title = await screen.findByRole(
      "heading",
      { level: 1, name: "Transport drop · ring R-12" },
      WAIT,
    );
    expect(title).toBeVisible();
    await findText(
      "Since 16 Nov 2026 · 01:00 · still open · 23 cells on 8 sites · 3 KPIs",
    );
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(crumbs).getByRole("link", { name: "Worklist" }),
    ).toHaveAttribute("href", expect.stringMatching(/\/issues$/));
    const facts = await region("Episode");
    expect(
      within(facts).getByText("PSCell change success · 12 cells"),
    ).toBeVisible();
    expect(within(facts).getByText("North cluster")).toBeVisible();
  });

  it("D3 shows the likely shared cause or says there is not enough data", async () => {
    renderEpisode();
    const cause = await region("Likely shared cause");
    expect(
      within(cause).getByText("Transport, High confidence, 82 percent"),
    ).toBeInTheDocument();
    expect(within(cause).getByText("High · 82%")).toBeVisible();
  });

  it("D3 says there is not enough data for a shared cause", async () => {
    vary("episodeNoSharedCause");
    renderEpisode();
    const cause = await region("Likely shared cause");
    expect(within(cause).getByText("No likely shared cause")).toBeVisible();
    expect(
      within(cause).getByRole("link", { name: "See what is missing" }),
    ).toBeVisible();
  });

  it("D3 switches the chart's KPI and shows it as a table", async () => {
    const user = userEvent.setup();
    const onUrlUpdate = vi.fn();
    renderEpisode(undefined, { search: "?kpi=dl_throughput", onUrlUpdate });
    const card = await region("What happened");
    await within(card).findAllByText("24 Mbps", {}, WAIT);
    await user.click(within(card).getByRole("button", { name: "Table" }));
    await waitFor(() =>
      expect(onUrlUpdate).toHaveBeenLastCalledWith(
        expect.objectContaining({
          queryString: expect.stringContaining("view=table"),
        }),
      ),
    );
    const table = within(card).getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(15);
    expect(within(table).getAllByText("24 Mbps").length).toBeGreaterThan(0);
    expect(
      within(table).getByRole("columnheader", { name: "Downlink throughput" }),
    ).toBeVisible();
  });

  it("D3 loads more cells", async () => {
    const user = userEvent.setup();
    renderEpisode(EPISODE_214);
    await findText("Showing 50 of 214 cells");
    const more = screen.getByRole("button", { name: "Show more" });
    await user.click(more);
    await findText("Showing 100 of 214 cells");
    expect(more).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(
      "50 more cells loaded",
    );
  });

  it("D3 keeps the cells shown when more fail to load", async () => {
    vary("episodeMoreFails");
    const user = userEvent.setup();
    renderEpisode(EPISODE_214);
    await findText("Showing 50 of 214 cells");
    await user.click(screen.getByRole("button", { name: "Show more" }));
    await findText("Couldn't load more cells.");
    expect(screen.getByText("Showing 50 of 214 cells")).toBeVisible();
  });
});

describe("D3 shows its states", () => {
  beforeEach(() => setWorklistControls());

  it("D3 shows the superseded banner with the latest results", async () => {
    vary("episodeSuperseded");
    renderEpisode();
    await findText("A later run replaced this one.");
    expect(
      screen.getByRole("link", { name: "Open the latest results" }),
    ).toBeVisible();
  });

  it("D3 shows the stale banner in the workspace zone", async () => {
    vary("episodeStale");
    renderEpisode();
    await findText(
      /Last file 17 Nov · 06:12, usual time 06:00 \(Asia\/Riyadh\)/,
    );
  });

  it("D3 shows the partial data strip", async () => {
    setWorklistControls({ scenario: "partial" });
    renderEpisode();
    await findText("Some data is missing for 17 Nov.");
    await findText(/Alarm data · Missing. 3 of 4 files loaded/);
  });

  it("D3 shows the page's error with Retry", async () => {
    setWorklistControls({ scenario: "error" });
    renderEpisode();
    await findText("Couldn't load the episode");
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });

  it("D3 is not found for an unknown episode", async () => {
    renderEpisode("019a8c37-0000-7000-8000-000000000000");
    await findText("Page not found");
  });

  it("D3 shows one card's error and keeps the rest", async () => {
    vary("episodeSeriesFails");
    renderEpisode();
    await findText("Couldn't load the chart");
    expect(
      await screen.findAllByRole("link", { name: "NR_0412_2" }, WAIT),
    ).not.toHaveLength(0);
  });

  it("D3 shows a cell name as text with the reason without cells.read", async () => {
    setWorklistControls({ rolePreset: "viewer", release: "mvp" });
    renderEpisode(undefined, { preset: "viewer", release: "mvp" });
    const names = await screen.findAllByText("NR_0412_2", {}, WAIT);
    expect(names.length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "NR_0412_2" })).toBeNull();
    expect(screen.getAllByText(/^Needs the .* role\.$/).length).toBeGreaterThan(
      0,
    );
  });
});
// D3's acceptance criteria in Vitest: the header, the cause, the KPI and table view, impact, more cells and each state.
