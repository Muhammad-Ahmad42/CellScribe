import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { regulatorDesk } from "../mocks/reply-regulator";
import {
  renderReply,
  setReplyControls,
  shownText,
} from "../mocks/reply-test-kit";
import { repliesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const CHANGED = "This reply changed since you opened it.";

const button = (name: string) => screen.getByRole("button", { name });
const field = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Reply text" });

async function openEditor(variant?: string) {
  if (variant) setReplyControls({ variants: { emailAgent: variant } });
  const saved = vi.spyOn(repliesService, "updateReply");
  const read = vi.spyOn(repliesService, "getReply");
  const user = userEvent.setup();
  renderReply();
  await screen.findByRole("heading", { level: 1 }, WAIT);
  await user.click(button("Edit"));
  await screen.findByRole("textbox", { name: "Reply text" }, WAIT);
  const save = () => user.click(button("Save the reply"));
  const ifMatch = (index: number) => saved.mock.calls[index]?.[3].ifMatch;
  return { user, saved, read, save, ifMatch };
}

const write = (text: string) =>
  repliesService.updateReply(NORTH.id, regulatorDesk.id, text, {
    idempotencyKey: crypto.randomUUID(),
    ifMatch: '"1"',
  });

describe("F5 edits the reply", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setReplyControls());

  it("focuses the text, refuses an empty one, saves with the version it opened on, and shows who edited it", async () => {
    const { user, save, ifMatch } = await openEditor();
    expect(field()).toHaveFocus();
    await user.clear(field());
    await save();
    expect(
      await screen.findByText("Write the reply before you save it.", {}, WAIT),
    ).toBeInTheDocument();
    await user.type(field(), "Dear desk, availability was 99.31%.");
    await save();
    expect(
      await screen.findByText("Reply saved", {}, WAIT),
    ).toBeInTheDocument();
    expect(ifMatch(0)).toBe('"1"');
    const head = screen.getByRole("heading", { name: "Draft reply" });
    expect(shownText(head.nextElementSibling)).toBe(
      "Edited by you at 08:40 · linked figures open their source rows",
    );
    expect(screen.getByText("1 of 1 figures match")).toBeInTheDocument();
    expect(
      screen.getByText("Reply saved. Number check: 1 of 1 figures match."),
    ).toBeInTheDocument();
    await vi.waitFor(() => expect(button("Edit")).toHaveFocus(), WAIT);
  });

  it("names the text once, and refuses one longer than the contract's 16,000 characters", async () => {
    const { save, saved } = await openEditor();
    expect(screen.getAllByText("Reply text")).toHaveLength(1);
    fireEvent.change(field(), { target: { value: "a".repeat(16001) } });
    await save();
    expect(
      await screen.findByText(
        "Shorten the reply to 16,000 characters or fewer.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(saved).not.toHaveBeenCalled();
    fireEvent.change(field(), { target: { value: "a".repeat(16000) } });
    await save();
    expect(
      await screen.findByText("Reply saved", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("holds a figure the source rows do not have, and Approve with it, until it is put right", async () => {
    const { user, save } = await openEditor();
    await user.clear(field());
    await user.type(field(), "Dear desk, availability was 99.99%.");
    await save();
    expect(
      await screen.findByText("0 of 1 figures match", {}, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Held back: 99\.99%; the source rows say 99\.31%\./),
    ).toBeInTheDocument();
    expect(button("Approve and send")).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Edit"));
    await user.clear(field());
    await user.type(field(), "Dear desk, availability was 99.31%.");
    await save();
    expect(
      await screen.findByText("1 of 1 figures match", {}, WAIT),
    ).toBeInTheDocument();
    expect(button("Approve and send")).not.toHaveAttribute("aria-disabled");
  });

  it("F5 edits the reply and keeps the text on a conflict: the version it opened on is sent, and the latest only after the banner", async () => {
    const { user, read, save, ifMatch } = await openEditor();
    await user.type(field(), " Mine.");
    const reads = read.mock.calls.length;
    await act(async () => void (await write("Someone else's text.")));
    await vi.waitFor(
      () => expect(read.mock.calls.length).toBeGreaterThan(reads),
      WAIT,
    );
    expect(field().value).toMatch(/ Mine\.$/);
    await save();
    expect(await screen.findByText(CHANGED, {}, WAIT)).toBeInTheDocument();
    expect(ifMatch(1)).toBe('"1"');
    expect(field().value).toMatch(/ Mine\.$/);
    await save();
    expect(
      await screen.findByText("Reply saved", {}, WAIT),
    ).toBeInTheDocument();
    expect(ifMatch(2)).toBe('"2"');
  });

  it("keeps the version through a live reload that changes nothing else", async () => {
    const { read, save, ifMatch } = await openEditor();
    const reads = read.mock.calls.length;
    act(() =>
      emitMockLiveEvent({
        type: "reply.updated",
        resource_type: "reply",
        resource_id: regulatorDesk.id,
        version: "1",
      }),
    );
    await vi.waitFor(
      () => expect(read.mock.calls.length).toBeGreaterThan(reads),
      WAIT,
    );
    await save();
    expect(
      await screen.findByText("Reply saved", {}, WAIT),
    ).toBeInTheDocument();
    expect(ifMatch(0)).toBe('"1"');
  });

  it("shows the API's message under the text on a 422, the text kept", async () => {
    const { user, save } = await openEditor("replyInvalid");
    await user.type(field(), " More.");
    await save();
    expect(
      await screen.findByText("Write the reply before you save it.", {}, WAIT),
    ).toBeInTheDocument();
    expect(field().value).toMatch(/ More\.$/);
    expect(field()).toHaveAttribute("aria-invalid", "true");
  });

  it("keeps unsaved text after Cancel, with focus back on Edit", async () => {
    const { user } = await openEditor();
    await user.type(field(), " More.");
    await user.click(button("Cancel"));
    expect(screen.queryByRole("textbox")).toBeNull();
    await vi.waitFor(() => expect(button("Edit")).toHaveFocus(), WAIT);
    await user.click(button("Edit"));
    expect(field().value).toMatch(/ More\.$/);
  });
});
// Unit tests of F5's editor (F5 AC8, §4.3): validation, If-Match pinned when it opens, a conflict, the number check run again, Cancel.
