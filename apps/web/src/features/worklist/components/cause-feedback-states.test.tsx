import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { problemFixtures } from "@/lib/mock";

import {
  button,
  choice,
  openCause,
  renderCause,
  WAIT,
} from "../mocks/cause-test-kit";
import { setWorklistControls } from "../mocks/worklist-test-kit";
import { issuesService } from "../services/issues-service.mock";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

const vary = (worklist: string) =>
  setWorklistControls({ variants: { worklist } });

const text = (words: string | RegExp) => screen.findByText(words, {}, WAIT);

const saveButton = (name: string) =>
  screen.findByRole("button", { name }, WAIT);

describe("O8 keeps the answer when a save fails", () => {
  beforeEach(() => setWorklistControls());

  it("O8 keeps the answer when a save fails and resends with the same key", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(issuesService, "labelCause");
    spy.mockRejectedValueOnce(problemFixtures.timeout);
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice(/Mobility/));
    await user.type(screen.getByRole("textbox"), "Kept note");
    await user.click(await button("Reject cause"));
    await text(/Couldn't save your feedback\./);
    expect(screen.getByRole("alert")).toHaveTextContent("Your answer is kept.");
    expect(screen.getByRole("textbox")).toHaveValue("Kept note");
    expect(await choice(/Mobility/)).toBeChecked();
    await user.click(await button("Reject cause"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const keys = spy.mock.calls.map((call) => call[3].idempotencyKey);
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it("O8 says why a rate-limited save waits", async () => {
    vary("labelRateLimited");
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "Is this the right cause?");
    await user.click(await button("Accept cause"));
    await text(/Too many requests\. Try again in \d+ seconds\./);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("O8 explains feedback a role cannot give", () => {
  it("O8 disables the main button, focusable, with the roles", async () => {
    setWorklistControls({ rolePreset: "viewer" });
    const user = userEvent.setup();
    renderCause("check", { preset: "viewer" });
    await openCause(user, "Is this the right cause?");
    const accept = await saveButton("Accept cause");
    expect(accept).toHaveAttribute("aria-disabled", "true");
    accept.focus();
    expect(accept).toHaveFocus();
    expect(accept.getAttribute("aria-describedby")).toBeTruthy();
    expect(accept).toHaveAccessibleDescription(
      /^Needs the Engineer.* Manager role\.$/,
    );
  });

  it("O8 shows the refusal when the API answers 403", async () => {
    vary("labelForbidden");
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "Is this the right cause?");
    await user.click(await button("Accept cause"));
    await text("You can't give cause feedback.");
    expect(await saveButton("Accept cause")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("O8 refuses feedback on a superseded issue", () => {
  it("O8 disables saving with its banner for a replaced run", async () => {
    vary("issueSuperseded");
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "Is this the right cause?");
    await screen.findAllByText(
      "A newer analysis replaced this issue.",
      {},
      WAIT,
    );
    expect(await saveButton("Accept cause")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("O8 shows the same banner when a save answers 409", async () => {
    vary("labelConflict");
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "Is this the right cause?");
    await user.click(await button("Accept cause"));
    await text("Your feedback wasn't saved.");
  });
});

describe("O8 other states", () => {
  beforeEach(() => setWorklistControls());

  it("O8 shows the skeleton while the issue loads, busy", async () => {
    setWorklistControls({ scenario: "slow" });
    const user = userEvent.setup();
    renderCause("check");
    await user.click(screen.getByRole("button", { name: "Open feedback" }));
    const status = await screen.findByText("Loading the cause", {}, WAIT);
    expect(status.parentElement).toHaveAttribute("aria-busy", "true");
  });

  it("O8 says the issue no longer exists on a 404", async () => {
    vary("issueNotFound");
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "This issue no longer exists");
    expect(
      await screen.findAllByRole("button", { name: "Close" }),
    ).toHaveLength(2);
  });

  it("O8 offers a retry when the issue read fails", async () => {
    vi.spyOn(issuesService, "getIssue").mockRejectedValueOnce(
      problemFixtures.timeout,
    );
    const user = userEvent.setup();
    renderCause("check");
    await user.click(screen.getByRole("button", { name: "Open feedback" }));
    await text("Couldn't load this cause");
    await user.click(await button("Retry"));
    await text("Accept cause");
  });

  it("O8 names who rejected the cause and when", async () => {
    vary("causeLabelledByOther");
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "Is this the right cause?");
    await text("Sara Nasser rejected this cause at 07:58.");
  });

  it("O8 offers Not sure yet alone when the issue has one cause", async () => {
    vary("issueOneCause");
    const user = userEvent.setup();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await choice("Not sure yet");
    expect(screen.getAllByRole("radio")).toHaveLength(1);
  });

  it("O8 keeps the other choices when the cause list fails", async () => {
    vary("causeListFails");
    const user = userEvent.setup();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice("Another cause"));
    await text("Couldn't load the cause list.");
    expect(screen.getByRole("radio", { name: /Mobility/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});
// Tests O8's states (O8 §8, §13): failed, rate-limited, refused, superseded, loading, not found, labelled and list error.
