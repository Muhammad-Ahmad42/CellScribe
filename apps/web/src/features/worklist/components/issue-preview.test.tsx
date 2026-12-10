import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MockControls } from "@/lib/mock/controls";

import {
  resetWorklistTriage,
  testIssuePreviewWords,
} from "../mocks/worklist-page-test-kit";
import {
  ISSUE,
  renderWorklist,
  setWorklistControls,
  WS,
} from "../mocks/worklist-test-kit";
import { IssuePreview } from "./issue-preview";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

function open(
  controls: Partial<MockControls> = {},
  preset = "engineer",
  id = ISSUE,
) {
  setWorklistControls({ rolePreset: preset, ...controls });
  resetWorklistTriage();
  renderWorklist(
    <IssuePreview workspaceId={WS} words={testIssuePreviewWords} />,
    {
      preset,
      search: `?issue=${id}`,
    },
  );
}

const preview = () => screen.findByRole("dialog", { name: "NR_0412_2" }, WAIT);

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("O16 issue preview", () => {
  it("O16 shows cause, impact and evidence", async () => {
    open();
    const box = await preview();
    expect(
      within(box).getByText("PSCell change success · 17 Nov"),
    ).toBeVisible();
    expect(
      within(box).getByRole("img", {
        name: "51.5%, against a normal of 74.5%",
      }),
    ).toBeVisible();
    expect(within(box).getByText("Critical")).toBeVisible();
    expect(
      within(box).getByRole("img", { name: "Transport, confidence high, 82%" }),
    ).toBeVisible();
    expect(within(box).getByText("4,812 failed")).toBeVisible();
    expect(
      within(box).getByText(/X2 setup success on the cell fell to 90\.2%/),
    ).toBeVisible();
    expect(within(box).getByText("Against:")).toBeVisible();
  });

  it("O16 opens issue analysis", async () => {
    open();
    const box = await preview();
    const link = within(box).getByRole("link", {
      name: "Open issue analysis for NR_0412_2",
    });
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining(`/issues/${ISSUE}`),
    );
  });

  it("O16 assigns an issue", async () => {
    open();
    const box = await preview();
    await userEvent.click(
      within(box).getByRole("button", { name: "Assign NR_0412_2" }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Sara Nasser" }, WAIT),
    );
    expect(
      await screen.findByText("Issue assigned to Sara Nasser", {}, WAIT),
    ).toBeVisible();
    expect(screen.getByText("Undo")).toBeInTheDocument();
  });

  it("O16 assigns an issue: withheld without issues.triage", async () => {
    open({}, "manager");
    const box = await preview();
    const assign = within(box).getByRole("button", {
      name: "Assign NR_0412_2",
    });
    expect(assign).toHaveAttribute("aria-disabled", "true");
    expect(assign).toHaveAccessibleDescription("Needs the Engineer role.");
  });

  it("O16 shows its states", async () => {
    open({ variants: { worklist: "issueSuperseded" } });
    const box = await preview();
    expect(within(box).getAllByText("A newer analysis replaced this issue.").length).toBeGreaterThan(0);
  });

  it("O16 shows its states: missing value and not enough data", async () => {
    open({ variants: { worklist: "previewMissingValue" } });
    expect((await screen.findAllByText("No value: /0 in the source", {}, WAIT)).length).toBeGreaterThan(0);
  });

  it("O16 shows its states: partial and stale", async () => {
    open({ scenario: "partial" });
    expect(await screen.findByText("Partial data.", {}, WAIT)).toBeVisible();
  });

  it("O16 shows its error forms", async () => {
    open({ variants: { worklist: "previewNotFound" } });
    expect(
      await screen.findByText("This issue no longer exists", {}, WAIT),
    ).toBeVisible();
  });

  it("O16 shows its error forms: error and retry", async () => {
    open({ variants: { worklist: "previewFails" } });
    expect(
      await screen.findByText("Couldn't load this issue", {}, WAIT),
    ).toBeVisible();
    setWorklistControls({ rolePreset: "engineer" });
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(
      () => expect(screen.queryByText("Couldn't load this issue")).toBeNull(),
      WAIT,
    );
  });
});
// O16's tests: facts and evidence, the D4 link, Assign and its reason, superseded, missing, partial and the error forms.
