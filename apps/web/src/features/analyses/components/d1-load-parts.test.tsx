import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { appError } from "@/lib/errors";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import {
  holdReferenceMorning,
  renderInPage,
  RUN,
  settled,
  testAnalysesWords,
  Toggled,
  WS,
} from "../mocks/analyses-test-kit";
import { loadsService } from "../services";
import { KeyKpisSection } from "./key-kpis-section-chunk";
import { TodaysLoadCard } from "./todays-load-card-chunk";

const words = testAnalysesWords();
const access = testAccessWords();
const card = (
  <TodaysLoadCard workspaceId={WS} words={words.load} access={access} />
);

const event = (
  type: "approval.decided" | "job.progress",
  resource_id: string,
) => ({ type, resource_type: null, resource_id, version: "1" });

describe("D1's load card", () => {
  beforeEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    holdReferenceMorning();
  });
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("D1 shows the run's state on Today's load: analysed, with its figures", async () => {
    renderInPage(card);
    await screen.findByText("Analysed 06:38");
    const load = screen.getByRole("region", { name: "Today's load" });
    expect(
      within(load).getByRole("img", { name: "Data health 92 out of 100" }),
    ).toBeInTheDocument();
    expect(load).toHaveTextContent("17 Nov · 4 files · 956 cells");
    expect(load).toHaveTextContent("31 issues · 4 critical · 11 major");
    expect(
      within(load).getByRole("link", { name: "Open results for 17 Nov" }),
    ).toHaveAttribute("href", `/w/${WS}/analyses/${RUN}`);
  });

  it.each([
    ["running", "Analysing", "Issues appear when the analysis finishes."],
    ["failed", "Analysis failed", "No issues: the analysis stopped."],
  ])(
    "D1 shows the run's state on Today's load: %s opens its progress",
    async (variant, pill, line) => {
      setMockControls({ variants: { analyses: variant } });
      renderInPage(card);
      await screen.findByText(pill);
      const load = screen.getByRole("region", { name: "Today's load" });
      expect(load).toHaveTextContent(line);
      expect(
        within(load).getByRole("link", { name: "Open progress for 17 Nov" }),
      ).toHaveAttribute("href", `/w/${WS}/analyses/${RUN}/progress`);
    },
  );

  it.each([
    ["loadFailed", "Load failed", "No analysis ran. Data health shows why."],
    ["checking", "Checking", "Data health appears when the check ends."],
  ])(
    "shows a load without a run by its own state: %s",
    async (variant, pill, line) => {
      setMockControls({ variants: { analyses: variant } });
      renderInPage(card);
      await screen.findByText(pill);
      const load = screen.getByRole("region", { name: "Today's load" });
      expect(load).toHaveTextContent(line);
      expect(within(load).queryByRole("link", { name: /^Open/ })).toBeNull();
    },
  );

  it("shows a missing data health score as a dash with its words, never a zero", async () => {
    setMockControls({ variants: { analyses: "notScored" } });
    renderInPage(card);
    const ring = await screen.findByRole("img", {
      name: "Data health not scored",
    });
    expect(ring.parentElement).toHaveTextContent("—");
    const load = screen.getByRole("region", { name: "Today's load" });
    expect(load).not.toHaveTextContent(/\b0\b/);
  });

  it("D1 keeps the page working when one card fails: Retry fills that card", async () => {
    vi.spyOn(loadsService, "getLatestLoad").mockRejectedValueOnce(
      appError("unavailable", { cause: "timeout", traceId: "trace-1" }),
    );
    renderInPage(
      <>
        {card}
        <KeyKpisSection workspaceId={WS} words={words.kpis} access={access} />
      </>,
    );
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load today's data");
    expect(alert).toHaveTextContent("The request timed out. Nothing was lost.");
    expect(alert).toHaveTextContent("Reference trace-1");
    expect(
      await screen.findByRole("article", { name: "Availability" }),
    ).toBeInTheDocument();
    await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Analysed 06:38")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("D1 shows only the cards the person may see: no load card without loads.read", async () => {
    setMockControls({ rolePreset: "care_agent" });
    const read = vi.spyOn(loadsService, "getLatestLoad");
    renderInPage(card);
    expect(await settled()).toBeEmptyDOMElement();
    expect(read).not.toHaveBeenCalled();
  });

  it("D1 refreshes one card per live event: the load follows its run, not approvals", async () => {
    const read = vi.spyOn(loadsService, "getLatestLoad");
    renderInPage(card);
    await screen.findByText("Analysed 06:38");
    emitMockLiveEvent(event("approval.decided", "any-approval"));
    await settled();
    expect(read).toHaveBeenCalledTimes(1);
    emitMockLiveEvent(event("job.progress", RUN));
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  });

  it("shows a change made elsewhere when the page is opened again", async () => {
    renderInPage(<Toggled>{card}</Toggled>);
    await screen.findByText("Analysed 06:38");
    const toggle = screen.getByRole("button", { name: "toggle" });
    await userEvent.click(toggle);
    const read = vi.spyOn(loadsService, "getLatestLoad");
    await userEvent.click(toggle);
    expect(screen.getByText("Analysed 06:38")).toBeInTheDocument();
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
  });
});
// Tests D1's load card: every state, a missing score, its error beside a working card, access, its live events and a reopened page.
