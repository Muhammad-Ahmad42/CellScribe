import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SendDecide } from "@/lib/approvals";
import { outgoingService } from "@/lib/approvals/services";
import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

import { renderSend, setSendControls } from "../mocks/send-test-kit";

const WAIT = { timeout: 4000 };
const TO = "quality.desk@regulator.example";

const primary = () =>
  screen.findByRole(
    "button",
    { name: `Approve and send the reply to ${TO}` },
    WAIT,
  );
const fails = (error: ReturnType<typeof appError>): SendDecide =>
  vi.fn(async () => ({ ok: false as const, error }));

beforeEach(() => {
  vi.restoreAllMocks();
  setSendControls();
});

describe("O6 handles a failed send", () => {
  it("O6 reads the message again and says it changed after a 412", async () => {
    const read = vi.spyOn(outgoingService, "getOutgoing");
    const decide = fails(
      appError("conflict", { status: 412, title: "Changed" }),
    );
    const { onClose } = renderSend({ decide });
    await userEvent.setup().click(await primary());
    expect(
      await screen.findByText(
        "This reply changed since you opened it.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each([
    [
      "a 409",
      appError("conflict", { status: 409, title: "Decided" }),
      "decided",
    ],
    ["a 404", appError("not_found", { status: 404, title: "Gone" }), "gone"],
    [
      "a 403",
      appError("permission", { status: 403, title: "No access" }),
      "forbidden",
    ],
  ])(
    "O6 closes for the opener's toast after %s",
    async (_name, error, reason) => {
      const { onClose } = renderSend({ decide: fails(error) });
      await userEvent.setup().click(await primary());
      await vi.waitFor(
        () => expect(onClose).toHaveBeenCalledWith({ kind: "closed", reason }),
        WAIT,
      );
    },
  );

  it("O6 stays open after a time-out, says nothing was sent, and sends again on the next press", async () => {
    const decide = fails(problemFixtures.timeout);
    const { onClose } = renderSend({ decide });
    const user = userEvent.setup();
    await user.click(await primary());
    const alert = await screen.findByText(
      "Couldn't approve the reply.",
      {},
      WAIT,
    );
    expect(alert.parentElement).toHaveTextContent(
      "The request timed out. Nothing was sent.",
    );
    await user.click(await primary());
    await vi.waitFor(() => expect(decide).toHaveBeenCalledTimes(2), WAIT);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("O6 waits out a 429 with its banner and a primary that does not send", async () => {
    const decide = fails(problemFixtures.rateLimited);
    renderSend({ decide });
    const user = userEvent.setup();
    await user.click(await primary());
    expect(
      await screen.findByText(
        /Too many requests\. Try again in 30 seconds\./,
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(await primary()).toHaveAttribute("aria-disabled", "true");
    await user.click(await primary());
    expect(decide).toHaveBeenCalledTimes(1);
  });
});

describe("O6 refuses what it cannot confirm", () => {
  it("O6 refuses a message with a figure held back, and says why", async () => {
    setSendControls({ variants: { approvalReasons: "outgoingFigureHeld" } });
    const { decide } = renderSend();
    const send = await primary();
    expect(
      await screen.findByText("5 of 6 figures match the data", {}, WAIT),
    ).toBeVisible();
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(send).toHaveAccessibleDescription(
      "A figure doesn't match its source rows.",
    );
    await userEvent.setup().click(send);
    expect(decide).not.toHaveBeenCalled();
  });

  it("O6 loads first: busy, and a primary that waits with its reason", async () => {
    vi.spyOn(outgoingService, "getOutgoing").mockReturnValue(
      new Promise(() => undefined),
    );
    const { decide } = renderSend();
    const send = await screen.findByRole(
      "button",
      { name: "Approve and send" },
      WAIT,
    );
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(send).toHaveAccessibleDescription("Loading the message");
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    await userEvent.setup().click(send);
    expect(decide).not.toHaveBeenCalled();
  });

  it("O6 says the read failed, sends nothing, and shows the message after Retry", async () => {
    const read = vi
      .spyOn(outgoingService, "getOutgoing")
      .mockRejectedValue(problemFixtures.timeout);
    const { decide } = renderSend();
    const user = userEvent.setup();
    expect(
      await screen.findByText("Couldn't load the message", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The request timed out. Nothing was sent."),
    ).toBeVisible();
    const send = screen.getByRole("button", { name: "Approve and send" });
    expect(send).toHaveAccessibleDescription("Load the message first");
    read.mockRestore();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(TO, {}, WAIT)).toBeInTheDocument();
    expect(decide).not.toHaveBeenCalled();
  });
});
// Unit tests of O6's failures (O6 AC7, AC8): a 412 reads again, 409, 404 and 403 close, a time-out and 429 stay; a held figure.
