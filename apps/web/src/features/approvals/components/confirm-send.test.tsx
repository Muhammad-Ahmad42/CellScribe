import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SendDecide } from "@/lib/approvals";
import {
  PACK_APPROVAL_ID,
  REGULATOR_HASH,
} from "@/lib/approvals/mocks/outgoing.fixtures";

import { renderSend, sendWords, setSendControls } from "../mocks/send-test-kit";

const WAIT = { timeout: 4000 };
const TITLE = "Send this reply outside the company?";
const TO = "quality.desk@regulator.example";

type User = ReturnType<typeof userEvent.setup>;

const dialog = () => screen.findByRole("dialog", { name: TITLE }, WAIT);
const primary = () =>
  screen.findByRole(
    "button",
    { name: `Approve and send the reply to ${TO}` },
    WAIT,
  );

beforeEach(() => {
  vi.restoreAllMocks();
  setSendControls();
});

describe("O6 shows the message as it will arrive", () => {
  it("O6 shows who receives it, the message, its attachment and the number check", async () => {
    renderSend();
    const box = await dialog();
    const words = sendWords();
    expect(within(box).getByText(words.warning)).toBeInTheDocument();
    expect(await within(box).findByText(TO, {}, WAIT)).toBeInTheDocument();
    expect(within(box).getAllByText(words.outside)).toHaveLength(1);
    expect(within(box).getByText("North region operations team")).toBeVisible();
    expect(
      within(box).getByText(
        "Re: North region: service availability for week 46",
      ),
    ).toBeVisible();
    expect(
      within(box).getByRole("list", { name: "Attachments" }),
    ).toHaveTextContent("North_week46_availability.xlsx, 184 kilobytes");
    expect(
      within(box).getByText("6 of 6 figures match the data"),
    ).toBeVisible();
    await vi.waitFor(
      () =>
        expect(box.querySelector("iframe")).toHaveAttribute(
          "title",
          "The message body",
        ),
      WAIT,
    );
    expect(await primary()).not.toHaveAttribute("aria-disabled");
  });

  it("O6 puts first focus on the choice that sends nothing, and names it by its result", async () => {
    renderSend({ secondary: "back" });
    await dialog();
    const back = await screen.findByRole("button", { name: "Back to edit" });
    await vi.waitFor(() => expect(back).toHaveFocus(), WAIT);
  });

  it("O6 names a pack as a pack, with its file in megabytes and its list of people", async () => {
    renderSend({
      subjectType: "compliance_pack",
      approvalId: PACK_APPROVAL_ID,
    });
    const box = await screen.findByRole(
      "dialog",
      { name: "Send this pack outside the company?" },
      WAIT,
    );
    expect(
      await within(box).findByText("Regulator desk · 2 people", {}, WAIT),
    ).toBeVisible();
    expect(
      within(box).getByRole("list", { name: "Attachments" }),
    ).toHaveTextContent("Compliance_pack_wk46.pdf, 1.1 megabytes");
  });
});

describe("O6 sends one approval per press", () => {
  it("O6 sends the hash it showed once, however many presses", async () => {
    const decide = vi.fn<SendDecide>(
      () =>
        new Promise((done) =>
          setTimeout(() => done({ ok: true, data: null }), 60),
        ),
    );
    const { onClose } = renderSend({ decide });
    const user = userEvent.setup();
    await user.dblClick(await primary());
    await vi.waitFor(
      () => expect(onClose).toHaveBeenCalledWith({ kind: "sent" }),
      WAIT,
    );
    expect(decide).toHaveBeenCalledTimes(1);
    expect(decide).toHaveBeenCalledWith(REGULATOR_HASH);
  });

  it("O6 says it is sending, and holds Escape and the other buttons while it does", async () => {
    const decide = vi.fn<SendDecide>(() => new Promise(() => undefined));
    const { onClose } = renderSend({ decide });
    const user = userEvent.setup();
    await user.click(await primary());
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Approving and sending the reply",
    );
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });
});

describe("O6 closes without sending", () => {
  it.each([
    [
      "Cancel",
      (user: User) =>
        user.click(screen.getByRole("button", { name: "Cancel" })),
    ],
    [
      "Close",
      (user: User) => user.click(screen.getByRole("button", { name: "Close" })),
    ],
    ["Escape", (user: User) => user.keyboard("{Escape}")],
  ])("O6 closes with %s and sends nothing", async (_name, act) => {
    const { decide, onClose } = renderSend();
    await dialog();
    await act(userEvent.setup());
    expect(onClose).toHaveBeenCalledWith({ kind: "cancel" });
    expect(decide).not.toHaveBeenCalled();
  });

  it("O6 hands the opener the choice to go back to its editor", async () => {
    const { decide, onClose } = renderSend({ secondary: "back" });
    await dialog();
    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: "Back to edit" }));
    expect(onClose).toHaveBeenCalledWith({ kind: "back" });
    expect(decide).not.toHaveBeenCalled();
  });
});
// Unit tests of O6 (O6 AC3, AC4, AC6): the message, one approval per press, and closing without sending.
