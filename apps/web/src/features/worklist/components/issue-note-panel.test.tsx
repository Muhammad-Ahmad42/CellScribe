import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { rejectWords } from "@/components/overlays/reject-test-kit";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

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
const button = (name: string | RegExp) =>
  screen.findByRole("button", { name }, WAIT);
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

const approval = async () =>
  (await notesService.getNote(WS, NOTE)).data.approval!;

describe("D4 approves the note", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setWorklistControls());

  it("once, however often it is pressed, and the buttons wait for the reload", async () => {
    const user = userEvent.setup();
    const sent = vi.spyOn(notesService, "decide");
    open();
    await user.dblClick(await button("Approve note"));
    expect(await text("Approved by you at 08:40.")).toHaveFocus();
    expect(sent).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Someone already decided/)).toBeNull();
    sent.mockRestore();
  });

  it("shows the banner when the note changed, and approves the version shown next", async () => {
    const user = userEvent.setup();
    choose("noteChanged");
    open();
    await user.click(await button("Approve note"));
    expect(await text(CHANGED)).toBeInTheDocument();
    expect(await text(/It now shows the latest version\./)).toBeInTheDocument();
    expect(await text("Edited by Layla Haddad")).toBeInTheDocument();
    await user.click(await button("Approve note"));
    expect(await text("Approved by you at 08:40.")).toBeInTheDocument();
    expect(screen.queryByText(CHANGED)).toBeNull();
  });

  it("names the cause of a failure and retries it", async () => {
    const user = userEvent.setup();
    choose("noteDecisionTimeout");
    open();
    await user.click(await button("Approve note"));
    expect(
      await text(/^Couldn't approve the note\. The request timed out\./),
    ).toBeInTheDocument();
    setWorklistControls();
    await user.click(await button("Retry"));
    expect(await text("Approved by you at 08:40.")).toBeInTheDocument();
  });

  it("Retry refuses a hash that changed since the press: nothing is sent, the banner shows", async () => {
    const user = userEvent.setup();
    choose("noteDecisionTimeout");
    open();
    await user.click(await button("Approve note"));
    const retry = await button("Retry");
    const { version } = await notesService.getNote(WS, NOTE);
    const seen = (await approval()).content_hash;
    await act(() =>
      notesService.updateNote(
        WS,
        NOTE,
        { text: "Somebody else wrote this." },
        { ifMatch: version, idempotencyKey: crypto.randomUUID() },
      ),
    );
    await text("Somebody else wrote this.");
    expect((await approval()).content_hash).not.toBe(seen);
    const sent = vi.spyOn(notesService, "decide");
    await user.click(retry);
    expect(await text(CHANGED)).toBeInTheDocument();
    expect(sent).not.toHaveBeenCalled();
    expect((await approval()).status).toBe("pending");
    sent.mockRestore();
  });

  it("disables Approve and Reject with their reason after a 403, and offers no Retry", async () => {
    const user = userEvent.setup();
    choose("noteDecisionForbidden");
    const { service } = open();
    await user.click(await button("Approve note"));
    await text(
      "Couldn't approve the note. Your role in North region doesn't allow this.",
    );
    for (const name of ["Approve note", "Reject"]) {
      const held = await button(name);
      await waitFor(() =>
        expect(held).toHaveAttribute("aria-disabled", "true"),
      );
      await user.hover(held);
      await screen.findAllByText("Needs the Reviewer or Manager role.");
      await user.unhover(held);
    }
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(await button("Edit")).not.toHaveAttribute("aria-disabled");
    expect(service.getMe.mock.calls.length).toBeGreaterThan(1);
  });

  it("D4 refreshes the note on a live decision", async () => {
    open();
    await button("Approve note");
    const { id } = await approval();
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: id,
        version: "rejected:cause_wrong",
      }),
    );
    expect(
      await text(/^Rejected by you at 08:40 · cause is wrong\.$/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve note" })).toBeNull();
  });
});

describe("D4 adds and removes suggested actions", () => {
  beforeEach(() => {
    announce.mockClear();
    setWorklistControls();
  });

  const boxes = async () => {
    const list = await screen.findAllByRole("checkbox", {}, WAIT);
    return list.filter((item) => !item.hasAttribute("disabled"));
  };
  const saved = () => noteMemory.read(NOTE)?.actions.map((a) => a.selected);

  it("keeps two quick ticks, one after the other, and announces them", async () => {
    const user = userEvent.setup();
    open();
    const [first, second] = await boxes();
    const before = saved();
    await user.click(first!);
    await user.click(second!);
    await waitFor(() => expect(announce).toHaveBeenCalledTimes(2));
    const changed = saved()?.filter((on, index) => on !== before?.[index]);
    expect(changed).toHaveLength(2);
    expect(screen.queryByText(/Couldn't update the note/)).toBeNull();
  });

  it("reverts the box when the change fails", async () => {
    const user = userEvent.setup();
    choose("tickFails");
    open();
    const [first] = await boxes();
    const was = (first as HTMLInputElement).checked;
    await user.click(first!);
    expect(await text(/^Couldn't update the note\. /)).toBeInTheDocument();
    expect(((await boxes())[0] as HTMLInputElement).checked).toBe(was);
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
// Component tests of D4's note over the mock: approving once, changed notes, failures, Retry on a changed hash, 403, live, and ticks.
