import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  PACK_APPROVAL_ID,
  PACK_HASH,
} from "@/lib/approvals/mocks/outgoing.fixtures";

import { mockDecide } from "../mocks/compliance-mock-writes";
import { PACK_IDS } from "../mocks/compliance-packs.fixtures";
import {
  holdReferenceMorning,
  renderPacks,
  resetPacks,
  WS,
} from "../mocks/compliance-test-kit";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

const WAIT = { timeout: 4000 };
const OPEN = `?pack=${PACK_IDS.week46}`;

beforeEach(() => {
  resetPacks();
  holdReferenceMorning();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  resetPacks();
});

async function openEditor(variant: string) {
  resetPacks({ variants: { reports: variant } });
  const user = userEvent.setup();
  renderPacks(WS, OPEN);
  await user.click(
    await screen.findByRole("button", { name: "Edit the cover note" }, WAIT),
  );
  return user;
}

async function typeInto(user: ReturnType<typeof userEvent.setup>) {
  const field = await screen.findByRole("textbox", { name: /Cover note/ });
  await user.clear(field);
  await user.type(field, "Availability missed the target.");
  await user.click(screen.getByRole("button", { name: "Save the cover note" }));
  return field;
}

describe("G3 Compliance packs writes", () => {
  it("G3 edits the cover note and keeps the text on a conflict", async () => {
    const user = await openEditor("packSaveChanged");
    const field = await typeInto(user);
    expect(
      await screen.findByText(
        "This note changed since you opened it.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(field).toHaveValue("Availability missed the target.");
  });

  it("G3 saves the cover note", async () => {
    const user = await openEditor("packDraft");
    await typeInto(user);
    expect(
      await screen.findByText("Cover note saved", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Availability missed the target.", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("G3 asks for text before it saves", async () => {
    const user = await openEditor("packDraft");
    const field = await screen.findByRole("textbox", { name: /Cover note/ });
    await user.clear(field);
    await user.click(
      screen.getByRole("button", { name: "Save the cover note" }),
    );
    expect(
      await screen.findByText("Write the cover note before you save it."),
    ).toBeInTheDocument();
  });

  it("G3 sends a pack for approval", async () => {
    resetPacks({ variants: { reports: "packDraft" } });
    const user = userEvent.setup();
    renderPacks(WS, OPEN);
    await user.click(
      await screen.findByRole("button", { name: "Send for approval" }, WAIT),
    );
    expect(
      await screen.findByText(/^Sent for approval · /, {}, WAIT),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Waiting for A manager/, {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit the cover note" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("G3 approves a pack through O6", async () => {
    const user = userEvent.setup();
    renderPacks(WS, OPEN);
    await user.click(
      await screen.findByRole("button", { name: /^Approve and send/ }, WAIT),
    );
    const dialog = within(await screen.findByRole("dialog", {}, WAIT));
    await user.click(
      await dialog.findByRole(
        "button",
        { name: /^Approve and send the pack/ },
        WAIT,
      ),
    );
    expect(
      await screen.findByText(/^Compliance pack approved · /, {}, WAIT),
    ).toBeInTheDocument();
    expect(await screen.findByText(/Sent on /, {}, WAIT)).toBeInTheDocument();
  });

  it("G3 handles a failed decision", async () => {
    resetPacks({ variants: { reports: "packDecisionTaken" } });
    const user = userEvent.setup();
    renderPacks(WS, OPEN);
    await user.click(
      await screen.findByRole("button", { name: /^Approve and send/ }, WAIT),
    );
    const dialog = within(await screen.findByRole("dialog", {}, WAIT));
    await user.click(
      await dialog.findByRole(
        "button",
        { name: /^Approve and send the pack/ },
        WAIT,
      ),
    );
    expect(
      await screen.findByText(/^Already decided: /, {}, WAIT),
    ).toBeInTheDocument();
  });

  it("G3 follows live approval events", async () => {
    renderPacks(WS, OPEN);
    await screen.findByText(/Waiting for A manager/, {}, WAIT);
    await act(async () => {
      mockDecide(WS, PACK_APPROVAL_ID, {
        decision: "approved",
        content_hash: PACK_HASH,
      });
    });
    expect(await screen.findByText(/Sent on /, {}, WAIT)).toBeInTheDocument();
    expect(
      await screen.findByText(/approved this pack\./, {}, WAIT),
    ).toBeInTheDocument();
  });

  it("G3 shows view only to a viewer", async () => {
    resetPacks({ rolePreset: "viewer" });
    renderPacks(WS, OPEN);
    expect(await screen.findByText("View only.", {}, WAIT)).toBeInTheDocument();
    const approve = screen.getByRole("button", { name: /^Approve and send/ });
    expect(approve).toHaveAttribute("aria-disabled", "true");
  });
});
// Tests of G3's writes (G3 §13): the cover note's save and conflict, the send for approval, O6's approval and a refused decision.
