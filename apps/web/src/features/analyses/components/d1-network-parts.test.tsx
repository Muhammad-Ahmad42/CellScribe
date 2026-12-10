import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import {
  holdReferenceMorning,
  renderInPage,
  settled,
  testAnalysesWords,
  WS,
} from "../mocks/analyses-test-kit";
import { KeyKpisSection } from "./key-kpis-section-chunk";
import { NetworkHealthCard } from "./network-health-card-chunk";

const words = testAnalysesWords();
const access = testAccessWords();

function networkParts() {
  return renderInPage(
    <>
      <KeyKpisSection workspaceId={WS} words={words.kpis} access={access} />
      <NetworkHealthCard
        workspaceId={WS}
        words={words.health}
        access={access}
      />
    </>,
  );
}

describe("D1's V1 network parts", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("show the four key KPIs with their comparisons at V1", async () => {
    networkParts();
    const section = await screen.findByRole("region", {
      name: "Key KPIs · North region",
    });
    await within(section).findByRole("article", { name: "Availability" });
    expect(within(section).getAllByRole("article")).toHaveLength(4);
    expect(section).toHaveTextContent("99.2%Target 99.0%");
    expect(section).toHaveTextContent("41 Mbpsvs 47 Mbps normal");
    const pscell = within(section).getByRole("article", {
      name: "PSCell change success",
    });
    expect(pscell).toHaveTextContent("Critical");
  });

  it("name the heatmap with its critical days and link Open map to D6", async () => {
    networkParts();
    const map = await screen.findByRole("img", {
      name: /^Heatmap of 6 groups/,
    });
    expect(map).toHaveAccessibleName(
      "Heatmap of 6 groups over 14 days, 4 to 17 Nov. Critical days: North on 16 and 17 Nov, Central on 17 Nov.",
    );
    expect(screen.queryByText("No data")).toBeNull();
    expect(screen.getByRole("link", { name: "Open map" })).toHaveAttribute(
      "href",
      `/w/${WS}/network-health?view=map`,
    );
  });

  it("show a missing KPI value and a missing day as missing, never as a value", async () => {
    setMockControls({ variants: { analyses: "notScored" } });
    networkParts();
    const kpi = await screen.findByRole("article", {
      name: "Downlink throughput",
    });
    expect(within(kpi).getByText("—")).toBeInTheDocument();
    expect(within(kpi).getByText("No value for this day")).toHaveClass(
      "sr-only",
    );
    const health = screen.getByRole("region", { name: "Network health" });
    const row = await within(health).findByRole("row", { name: /^South/ });
    expect(within(row).getAllByText("No data")).toHaveLength(1);
    expect(within(health).getAllByText("No data").length).toBeGreaterThan(1);
  });

  it("D1 hides the V1 cards at release MVP: both are absent", async () => {
    setMockControls({ release: "mvp" });
    networkParts();
    expect(await settled()).toBeEmptyDOMElement();
  });

  it("show their own errors when their reads fail", async () => {
    setMockControls({ overrides: { analyses: "error" } });
    networkParts();
    expect(
      await screen.findByText("Couldn't load the key KPIs"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Couldn't load network health"),
    ).toBeInTheDocument();
  });
});
// Tests D1's V1 network parts: the key KPI cards, the heatmap's name and link, missing values, their absence at MVP, and their errors.
