import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  renderInPage,
  RUN,
  settled,
  testAnalysesWords,
  WS,
} from "../mocks/analyses-test-kit";
import { KeyKpisSection } from "./key-kpis-section-chunk";
import { NetworkHealthCard } from "./network-health-card-chunk";
import { RunPage } from "./run-page-chunk";
import { RunResultsHeader } from "./run-results-header-chunk";
import { RunStatCards } from "./run-stat-cards-chunk";
import { TodaysLoadCard } from "./todays-load-card-chunk";

const code = vi.hoisted(() => ({ fails: false }));

function arrive<T>(part: T): T {
  if (code.fails) throw new Error("the chunk did not load");
  return part;
}

vi.mock("./run-parts", () => ({
  get RunPage() {
    return arrive(() => <p>the page</p>);
  },
  get RunResultsHeader() {
    return arrive(() => <p>the header</p>);
  },
  get RunStatCards() {
    return arrive(() => <p>the stats</p>);
  },
}));
vi.mock("./key-kpis-section", () => ({
  get KeyKpisSection() {
    return arrive(() => <p>the kpis</p>);
  },
}));
vi.mock("./network-health-card", () => ({
  get NetworkHealthCard() {
    return arrive(() => <p>the health</p>);
  },
}));
vi.mock("./todays-load-card", () => ({
  get TodaysLoadCard() {
    return arrive(() => <p>the load</p>);
  },
}));

const words = testAnalysesWords();
const access = testAccessWords();
const run = { workspaceId: WS, runId: RUN };

const parts = [
  ["Couldn't load today's data", "the load"],
  ["Couldn't load the key KPIs", "the kpis"],
  ["Couldn't load network health", "the health"],
  ["Couldn't load this analysis", "the stats"],
] as const;

const page = (
  <>
    <TodaysLoadCard workspaceId={WS} words={words.load} access={access} />
    <KeyKpisSection workspaceId={WS} words={words.kpis} access={access} />
    <NetworkHealthCard workspaceId={WS} words={words.health} access={access} />
    <RunStatCards {...run} words={words} access={access} />
    <p>the rest of the page</p>
  </>
);

describe("an analyses part whose code does not arrive fails alone", () => {
  beforeEach(() => {
    code.fails = true;
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });

  it("D1's cards say they can't load beside the rest of the page, and Retry brings each", async () => {
    renderInPage(page);
    await settled();
    for (const [title] of parts) {
      expect((await screen.findAllByText(title)).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("the rest of the page")).toBeInTheDocument();
    code.fails = false;
    const user = userEvent.setup();
    for (const [, loaded] of parts) {
      const [retry] = screen.getAllByRole("button", { name: "Retry" });
      await user.click(retry!);
      expect(await screen.findByText(loaded)).toBeInTheDocument();
    }
  });

  it("E6's page shows its own error with Retry, and its header too", async () => {
    const page = { ...run, page: "Analysis results", access, header: null };
    renderInPage(
      <>
        <RunPage {...page} words={words}>
          <p>the parts</p>
        </RunPage>
        <RunResultsHeader
          {...run}
          listLabel="Analyses"
          words={words}
          access={access}
        />
      </>,
    );
    expect(
      (await screen.findAllByText("Couldn't load this analysis")).length,
    ).toBe(2);
    code.fails = false;
    await userEvent
      .setup()
      .click(screen.getAllByRole("button", { name: "Retry" })[0]!);
    expect(await screen.findByText("the page")).toBeInTheDocument();
  });
});
// The analyses parts as chunks (P147): each fails for itself with its own title and Retry, beside the rest of the page.
