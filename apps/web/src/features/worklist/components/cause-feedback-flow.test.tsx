import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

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

const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

const posted = () => vi.spyOn(issuesService, "labelCause");

describe("O8 check form", () => {
  beforeEach(() => setWorklistControls());

  it("O8 accepts a cause", async () => {
    const user = userEvent.setup();
    const spy = posted();
    renderCause("check");
    const dialog = await openCause(user, "Is this the right cause?");
    expect(dialog).toHaveTextContent("NR_0412_2 · PSCell change success");
    expect(dialog).toHaveTextContent("Transport · X2 link degraded");
    await user.click(await button("Accept cause"));
    await closed();
    await screen.findByText("Cause accepted · NR_0412_2", {}, WAIT);
    const [, , body, options] = spy.mock.calls[0]!;
    expect(body).toEqual({ cause_code: "x2_link_fault", verdict: "accepted" });
    expect(options.idempotencyKey).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Open feedback" }),
      ).toHaveFocus(),
    );
  });

  it("O8 swaps to the reject form and lists the issue's other causes", async () => {
    const user = userEvent.setup();
    renderCause("check");
    await openCause(user, "Is this the right cause?");
    await user.click(await button("Choose another"));
    const reject = await screen.findByRole("dialog", {
      name: "Reject the cause",
    });
    const names = within(reject)
      .getAllByRole("radio")
      .map((radio) => radio.closest("label")?.textContent);
    expect(names).toEqual([
      "Mobility · missing neighbour relation · Low · 14%",
      "Radio · uplink interference · Low · 4%",
      "Not sure yet",
    ]);
  });
});

describe("O8 reject form", () => {
  beforeEach(() => setWorklistControls());

  it("O8 lists the issue's other causes and keeps Another cause out when the list adds none", async () => {
    const user = userEvent.setup();
    renderCause("reject");
    const dialog = await openCause(user, "Reject the cause");
    expect(dialog).toHaveTextContent("CellScribe suggested");
    await choice(/Mobility/);
    expect(screen.queryByRole("radio", { name: "Another cause" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Not sure yet" })).toBeVisible();
  });

  it("O8 offers the workspace's cause list", async () => {
    setWorklistControls({ variants: { worklist: "causesWider" } });
    const user = userEvent.setup();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice("Another cause"));
    const select = await screen.findByRole("combobox", {}, WAIT);
    await user.click(select);
    expect(
      await screen.findByRole("option", { name: "Core · core congestion" }),
    ).toBeVisible();
    expect(screen.queryByRole("option", { name: /X2 link/ })).toBeNull();
  });

  it("O8 asks for the right cause and posts nothing", async () => {
    const user = userEvent.setup();
    const spy = posted();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await button("Reject cause"));
    await screen.findByText("Choose the right cause, or Not sure yet.");
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("O8 asks for a cause from the list when Another cause has no pick", async () => {
    setWorklistControls({ variants: { worklist: "causesWider" } });
    const user = userEvent.setup();
    const spy = posted();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice("Another cause"));
    await user.click(await button("Reject cause"));
    await screen.findByText("Choose a cause from the list.");
    expect(spy).not.toHaveBeenCalled();
  });

  it("O8 rejects a cause and records the right one", async () => {
    const user = userEvent.setup();
    const spy = posted();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice(/Mobility/));
    await user.type(screen.getByRole("textbox"), "Neighbour missing");
    await user.click(await button("Reject cause"));
    await closed();
    await screen.findByText("Feedback saved · NR_0412_2", {}, WAIT);
    expect(spy.mock.calls[0]![2]).toEqual({
      cause_code: "x2_link_fault",
      verdict: "rejected",
      right_cause_code: "missing_neighbour",
      note: "Neighbour missing",
    });
  });

  it("O8 stores Not sure yet without a right cause", async () => {
    const user = userEvent.setup();
    const spy = posted();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice("Not sure yet"));
    await user.click(await button("Reject cause"));
    await closed();
    expect(spy.mock.calls[0]![2]).toMatchObject({ verdict: "not_sure" });
  });

  it("O8 keeps the note under 500 characters", async () => {
    const user = userEvent.setup();
    const spy = posted();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await user.click(await choice("Not sure yet"));
    await user.click(screen.getByRole("textbox"));
    await user.paste("a".repeat(501));
    await user.click(await button("Reject cause"));
    await screen.findByText("Keep the note under 500 characters.");
    expect(spy).not.toHaveBeenCalled();
  });

  it("O8 keeps a typed note from Escape and closes when it is empty", async () => {
    const user = userEvent.setup();
    renderCause("reject");
    await openCause(user, "Reject the cause");
    await choice(/Mobility/);
    await user.keyboard("{Escape}");
    await closed();
    await openCause(user, "Reject the cause");
    await user.type(screen.getByRole("textbox"), "Keep me");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("Keep me");
  });
});
// Tests O8's happy paths (O8 §13, criteria 3 to 7): accept, swap to reject, the choices, validation and the rejecting write.
