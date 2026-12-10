import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { rejectWords } from "@/components/overlays/reject-test-kit";
import { emitMockEvent } from "@/lib/realtime/mocks";

import { issuesFixtures } from "../mocks/issues.fixtures";
import {
  renderWorklist,
  setWorklistControls,
  testIssueWords,
  WS,
} from "../mocks/worklist-test-kit";
import { notesService } from "../services/notes-service.mock";
import { IssueNotePanel } from "./issue-note-panel";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/issues",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const text = (words: string | RegExp) => screen.findByText(words, {}, WAIT);
const choose = (worklist: string) =>
  setWorklistControls({ variants: { worklist } });

const panel = () =>
  renderWorklist(
    <IssueNotePanel
      workspaceId={WS}
      issue={issuesFixtures.nr04122}
      zone="Asia/Riyadh"
      words={testIssueWords}
      rejectWords={rejectWords}
      announce={() => undefined}
      onFigure={() => undefined}
    />,
  );

type User = ReturnType<typeof userEvent.setup>;

const openDialog = async (user: User) => {
  await user.click(await screen.findByRole("button", { name: "Reject" }, WAIT));
  return screen.findByRole("dialog", { name: "Reject the note" }, WAIT);
};

async function fill(user: User) {
  await user.click(
    await screen.findByRole("radio", { name: "The cause is wrong" }, WAIT),
  );
  await user.type(screen.getByRole("textbox"), "Ring was healthy");
}

const press = (user: User) =>
  user.click(screen.getByRole("button", { name: "Reject note" }));

async function rejectOnce() {
  const user = userEvent.setup();
  const result = panel();
  const dialog = await openDialog(user);
  await fill(user);
  await press(user);
  return { user, dialog, ...result };
}

const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe("O7 keeps what was typed", () => {
  it("restores the reason and the note after Cancel and after Escape", async () => {
    const user = userEvent.setup();
    setWorklistControls();
    panel();
    await openDialog(user);
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await closed();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reject" })).toHaveFocus(),
    );
    await openDialog(user);
    expect(
      await screen.findByRole("radio", { name: "The cause is wrong" }, WAIT),
    ).toBeChecked();
    expect(screen.getByRole("textbox")).toHaveValue("Ring was healthy");
    await user.keyboard("{Escape}");
    await closed();
    await openDialog(user);
    expect(screen.getByRole("textbox")).toHaveValue("Ring was healthy");
  });

  async function expectNoDraft(user: User) {
    await openDialog(user);
    await screen.findByRole("radio", { name: "The cause is wrong" }, WAIT);
    expect(screen.getByRole("textbox")).toHaveValue("");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toBeChecked();
    }
  }

  it("clears the draft after a rejection that succeeds", async () => {
    setWorklistControls();
    const { user } = await rejectOnce();
    await text("Rejected by you at 08:40 · cause is wrong.");
    await closed();
    setWorklistControls();
    act(() => emitMockEvent("reset"));
    await expectNoDraft(user);
  });

  it("clears the draft when someone else decided first (409)", async () => {
    choose("noteDecided");
    const { user } = await rejectOnce();
    await text(/^Someone already decided this note/);
    await closed();
    await expectNoDraft(user);
  });
});

describe("O7 handles a failed rejection", () => {
  beforeEach(() => setWorklistControls());

  it.each([
    [
      "noteDecisionTimeout",
      /Couldn't reject the note\..*timed out\..* Your reason is kept\./,
    ],
    [
      "noteDecisionRateLimited",
      /Too many requests\. Try again in \d+ seconds\./,
    ],
    ["noteDecisionInvalid", /Choose a reason\./],
    ["noteChanged", /This note changed since you opened it\./],
  ])("%s keeps O7 open with the typed reason", async (variant, line) => {
    choose(variant);
    const { dialog } = await rejectOnce();
    await waitFor(() => expect(dialog).toHaveTextContent(line), WAIT);
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("Ring was healthy");
  });

  it.each([
    ["noteDecisionGone", "The note no longer exists. The page is up to date."],
    ["noteDecisionForbidden", "You don't have access to reject the note."],
    ["noteDecided", "Someone already decided this note."],
  ])("%s closes O7 and says why", async (variant, line) => {
    choose(variant);
    const { service } = await rejectOnce();
    expect(await text(line)).toBeInTheDocument();
    await closed();
    if (variant === "noteDecisionForbidden") {
      await waitFor(() =>
        expect(vi.mocked(service.getMe).mock.calls.length).toBeGreaterThan(1),
      );
    }
  });

  it("sends the new hash after a 412, with the reason kept", async () => {
    choose("noteChanged");
    const sent = vi.spyOn(notesService, "decide");
    const { user } = await rejectOnce();
    await text(/^This note changed since you opened it\./);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reject note" })).toBeEnabled(),
    );
    await press(user);
    await text("Rejected by you at 08:40 · cause is wrong.");
    const [first, second] = sent.mock.calls.map((call) => call[2]);
    expect(first?.content_hash).not.toBe(second?.content_hash);
    const keys = sent.mock.calls.map((call) => call[3].idempotencyKey);
    expect(keys[0]).not.toBe(keys[1]);
    sent.mockRestore();
  });

  it("O7 sends one rejection per press and focuses D4's decided line", async () => {
    const user = userEvent.setup();
    const sent = vi.spyOn(notesService, "decide");
    panel();
    await openDialog(user);
    await fill(user);
    await user.dblClick(screen.getByRole("button", { name: "Reject note" }));
    expect(
      await text("Rejected by you at 08:40 · cause is wrong."),
    ).toHaveFocus();
    expect(sent).toHaveBeenCalledTimes(1);
    sent.mockRestore();
  });
});
// Component tests of O7 from D4 over the mock: drafts kept and cleared, each refusal's copy, the 412's new hash, and one rejection.
