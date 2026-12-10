import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";
import { setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { deferred } from "@/lib/session/mocks/session-test-kit";

import {
  checklistPage,
  renderSetupPage,
  setSetupPage,
  stepCard,
  withSetup,
} from "../mocks/setup-checklist-kit";
import { setupService } from "../services";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const INVITE = "Invite the team";
const SKIP = "Skip Invite the team";
const UNDO = "Undo skip Invite the team";
const CONFLICT =
  "This checklist changed since you opened it. It now shows the latest state.";

const press = (name: string) => screen.findByRole("button", { name });

async function openAndSkip() {
  const { user } = renderSetupPage(checklistPage);
  await user.click(await press(SKIP));
  return user;
}

describe("B5 skips (B5 §7)", () => {
  beforeEach(() => setSetupPage());

  it("B5 skips an optional step and offers Undo", async () => {
    const update = vi.spyOn(setupService, "updateStep");
    const user = await openAndSkip();
    expect(
      await screen.findByText(`Step skipped · ${INVITE}`),
    ).toBeInTheDocument();
    const card = await stepCard(INVITE);
    expect(card.getByText("Skipped")).toBeInTheDocument();
    expect(
      card.getByText("Skipped by Layla Haddad on 18 Nov 2026"),
    ).toBeInTheDocument();
    expect(card.getByRole("link", { name: /^Resume/ })).toBeInTheDocument();
    expect(update).toHaveBeenLastCalledWith(
      NORTH.id,
      "invite_team",
      { skipped: true },
      expect.objectContaining({ ifMatch: '"2"' }),
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(
      await screen.findByText(`Step back on the checklist · ${INVITE}`),
    ).toBeInTheDocument();
    expect(card.getByText("To do")).toBeInTheDocument();
    expect(update).toHaveBeenLastCalledWith(
      NORTH.id,
      "invite_team",
      { skipped: false },
      expect.objectContaining({ ifMatch: '"3"' }),
    );
  });

  it("B5 shows Skip only on the optional steps the API allows", async () => {
    renderSetupPage(checklistPage);
    await stepCard(INVITE);
    const names = screen
      .getAllByRole("button", { name: /^(Skip|Undo skip) / })
      .map((each) => each.textContent);
    expect(names).toEqual(["Undo skip", "Skip"]);
    expect(
      await press("Undo skip Review the action library"),
    ).toBeInTheDocument();
    expect(await press(SKIP)).toBeInTheDocument();
  });

  it("B5 undoes a skip from its card and keeps the focus on the button", async () => {
    const user = await openAndSkip();
    const undo = await press(UNDO);
    await waitFor(() => expect(undo).toHaveFocus());
    await user.click(undo);
    expect(
      await screen.findByText(`Step back on the checklist · ${INVITE}`),
    ).toBeInTheDocument();
    expect(await press(SKIP)).toHaveFocus();
  });

  it("B5 sends two skips one after the other, each with the newest version", async () => {
    const update = vi.spyOn(setupService, "updateStep");
    const { user } = renderSetupPage(checklistPage);
    await user.click(await press("Undo skip Review the action library"));
    await user.click(await press(SKIP));
    await screen.findByText(`Step skipped · ${INVITE}`);
    expect(update.mock.calls.map((call) => call[3].ifMatch)).toEqual([
      '"2"',
      '"3"',
    ]);
  });

  it("B5 reloads after a conflict", async () => {
    withSetup("stepChanged");
    const read = vi.spyOn(setupService, "getSetup");
    const user = await openAndSkip();
    expect(await screen.findByText(CONFLICT)).toBeInTheDocument();
    expect(
      await screen.findByText("North region · 3 of 6 steps done"),
    ).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/^Step skipped/)).toBeNull();
    await user.click(await press(SKIP));
    expect(
      await screen.findByText(`Step skipped · ${INVITE}`),
    ).toBeInTheDocument();
    expect(screen.queryByText(CONFLICT)).toBeNull();
  });

  it("B5 says the latest state shows only once it does, and not if the reload fails", async () => {
    withSetup("stepChanged");
    const { user } = renderSetupPage(checklistPage);
    const skip = await press(SKIP);
    const waiting = deferred<never>();
    vi.spyOn(setupService, "getSetup").mockReturnValue(waiting.promise);
    await user.click(skip);
    expect(screen.queryByText(CONFLICT)).toBeNull();
    waiting.reject(appError("unavailable", { status: 503 }));
    expect(
      await screen.findByText("Couldn't skip the step"),
    ).toBeInTheDocument();
    expect(screen.queryByText(CONFLICT)).toBeNull();
  });

  it("B5 says it couldn't skip the step, keeps it, and retries", async () => {
    withSetup("stepSkipFails");
    const user = await openAndSkip();
    expect(
      await screen.findByText("Couldn't skip the step"),
    ).toBeInTheDocument();
    expect((await stepCard(INVITE)).getByText("To do")).toBeInTheDocument();
    setMockControls({ variants: {} });
    await user.click(await press("Retry"));
    expect(
      await screen.findByText(`Step skipped · ${INVITE}`),
    ).toBeInTheDocument();
  });

  it("B5 says it couldn't undo the skip, and retries", async () => {
    withSetup("stepSkipTimeout");
    const { user } = renderSetupPage(checklistPage);
    await user.click(await press("Undo skip Review the action library"));
    expect(
      await screen.findByText("Couldn't undo the skip"),
    ).toBeInTheDocument();
    expect(await press("Retry")).toBeInTheDocument();
  });

  it("B5 says how long to wait after too many requests", async () => {
    withSetup("stepSkipRateLimited");
    await openAndSkip();
    expect(
      await screen.findByText("Too many requests. Try again in 30 seconds."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it("B5 reads the checklist again when a skip is refused", async () => {
    withSetup("stepSkipForbidden");
    const read = vi.spyOn(setupService, "getSetup");
    await openAndSkip();
    expect(
      await screen.findByText("Couldn't skip the step"),
    ).toBeInTheDocument();
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  });
});
// B5's skips (AC4, AC10): the toast with Undo, If-Match, the conflict banner that reloads, and the failures with Retry or a wait.
