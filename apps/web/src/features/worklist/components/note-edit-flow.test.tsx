import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { rejectWords } from "@/components/overlays/reject-test-kit";
import { emitMockEvent } from "@/lib/realtime/mocks";

import { issuesFixtures } from "../mocks/issues.fixtures";
import { noteMemory } from "../mocks/mock-note-memory";
import {
  NOTE,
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
const CHANGED = "This note changed since you opened it.";
const announce = vi.fn();
const button = (name: string) => screen.findByRole("button", { name }, WAIT);
const text = (words: string | RegExp) => screen.findByText(words, {}, WAIT);
const choose = (worklist: string) =>
  setWorklistControls({ variants: { worklist } });

const open = () =>
  renderWorklist(
    <IssueNotePanel
      workspaceId={WS}
      issue={issuesFixtures.nr04122}
      zone="Asia/Riyadh"
      words={testIssueWords}
      rejectWords={rejectWords}
      announce={announce}
      onFigure={() => undefined}
    />,
  );

type User = ReturnType<typeof userEvent.setup>;

async function editTo(user: User, words: string) {
  await user.click(await button("Edit"));
  const field = await screen.findByRole("textbox", { name: "Note text" }, WAIT);
  await user.clear(field);
  await user.type(field, words);
  return field;
}

const save = async (user: User) => user.click(await button("Save the note"));

async function changedElsewhere() {
  const { version } = await notesService.getNote(WS, NOTE);
  await notesService.updateNote(
    WS,
    NOTE,
    { text: "Somebody else wrote this." },
    { ifMatch: version, idempotencyKey: crypto.randomUUID() },
  );
  act(() => emitMockEvent("reset"));
}

describe("D4 edits the note and keeps the text on a conflict", () => {
  beforeEach(() => {
    announce.mockClear();
    setWorklistControls();
  });

  it("keeps the number check and the sources in the card while editing", async () => {
    const user = userEvent.setup();
    open();
    const field = await editTo(user, "My own text.");
    const card = field.closest("section")!;
    expect(within(card).getByText("Number check:")).toBeInTheDocument();
    expect(within(card).getByText("Data used")).toBeInTheDocument();
    expect(within(card).getByText("Not checked")).toBeInTheDocument();
    expect(within(card).queryByText(/^Approved notes go into/)).toBeNull();
  });

  it("an update arriving with the editor open gets the 412 banner and the latest text, then saves", async () => {
    const user = userEvent.setup();
    open();
    const field = await editTo(user, "My own text.");
    await changedElsewhere();
    const sent = vi.spyOn(notesService, "updateNote");
    await save(user);
    expect(await text(CHANGED)).toBeInTheDocument();
    expect(await text("Somebody else wrote this.")).toBeInTheDocument();
    expect(field).toHaveValue("My own text.");
    await save(user);
    expect(await text("Note saved")).toBeInTheDocument();
    const [first, second] = sent.mock.calls.map((call) => call[3].ifMatch);
    expect(first).not.toBe(second);
    expect(await text(/My own text\./)).toBeInTheDocument();
    expect(screen.queryByText("Somebody else wrote this.")).toBeNull();
    expect(announce).toHaveBeenCalledWith(
      expect.stringMatching(/^Note saved\. Number check: /),
    );
    sent.mockRestore();
  });

  it("names who wrote the latest text", async () => {
    const user = userEvent.setup();
    choose("noteSaveConflict");
    open();
    await editTo(user, "My own text.");
    await save(user);
    expect(await text("Edited by Layla Haddad")).toBeInTheDocument();
    expect(await text(/The transport team is checking/)).toBeInTheDocument();
  });

  it("a tick made while editing does not break the save", async () => {
    const user = userEvent.setup();
    open();
    await editTo(user, "My own text.");
    const [box] = screen.getAllByRole("checkbox");
    const was = (box as HTMLInputElement).checked;
    await user.click(box!);
    await waitFor(() => expect(announce).toHaveBeenCalledTimes(1));
    await save(user);
    expect(await text("Note saved")).toBeInTheDocument();
    expect(screen.queryByText(CHANGED)).toBeNull();
    const kept = noteMemory.read(NOTE);
    expect(kept?.actions[0]?.selected).toBe(!was);
    expect(JSON.stringify(kept?.body)).toContain("My own text.");
  });

  it("a save pressed while a tick is on its way waits for it", async () => {
    const user = userEvent.setup();
    open();
    await editTo(user, "My own text.");
    const { updateNote } = notesService;
    const slow = vi.spyOn(notesService, "updateNote");
    slow.mockImplementationOnce(async (...call) => {
      await new Promise((done) => setTimeout(done, 80));
      return updateNote(...call);
    });
    await user.click(screen.getAllByRole("checkbox")[0]!);
    await save(user);
    expect(slow).toHaveBeenCalledTimes(1);
    expect(await text("Note saved")).toBeInTheDocument();
    expect(slow.mock.calls[1]?.[3].ifMatch).toBe('"4"');
    expect(screen.queryByText(CHANGED)).toBeNull();
    slow.mockRestore();
  });

  it("a tick after someone else's change does not hide that change from the save", async () => {
    const user = userEvent.setup();
    open();
    await editTo(user, "My own text.");
    await changedElsewhere();
    await waitFor(() =>
      expect(screen.queryByText(/5 of 5 figures match/)).toBeNull(),
    );
    await user.click(screen.getAllByRole("checkbox")[0]!);
    await waitFor(() => expect(announce).toHaveBeenCalledTimes(1));
    await save(user);
    expect(await text(CHANGED)).toBeInTheDocument();
  });

  it("Cancel clears the problem and returns the focus to Edit", async () => {
    const user = userEvent.setup();
    choose("noteSaveConflict");
    open();
    await editTo(user, "My own text.");
    await save(user);
    await text(CHANGED);
    await user.click(await button("Cancel"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus(),
    );
    await user.click(await button("Edit"));
    await screen.findByRole("textbox", { name: "Note text" }, WAIT);
    expect(screen.queryByText(CHANGED)).toBeNull();
  });

  it("shows the API's message on a refused text and keeps it", async () => {
    const user = userEvent.setup();
    choose("noteSaveRefused");
    open();
    const field = await editTo(user, "Kept.");
    await save(user);
    await text("Write the note before you save it.");
    expect(field).toHaveValue("Kept.");
  });
});
// Component tests of editing D4's note over the mock: the check kept, the 412 with the latest text, ticks while editing, Cancel, 422.
