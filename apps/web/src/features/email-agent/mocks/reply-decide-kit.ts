import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, vi } from "vitest";

import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type { Reply } from "../schemas/reply-schema";
import { repliesService } from "../services";
import { regulatorDesk } from "./reply-regulator";
import { renderReply, setReplyControls } from "./reply-test-kit";

export const WAIT = { timeout: 4000 };
export const CHANGED = "This reply changed since you opened it.";

export const approve = () =>
  screen.findByRole("button", { name: "Approve and send" }, WAIT);

export const serve = (reply: Reply) =>
  vi
    .spyOn(repliesService, "getReply")
    .mockResolvedValue({ reply, version: `"${reply.version}"` });

const rehashedOf = (reply: Reply): Reply => ({
  ...reply,
  version: 2,
  approval: reply.approval && {
    ...reply.approval,
    content_hash: "sha256:0f0f",
  },
});

export const rehashed = rehashedOf(regulatorDesk);
const insideOf = (reply: Reply): Reply => ({
  ...reply,
  kind: "reply",
  recipients: {
    ...reply.recipients,
    to: reply.recipients.to.map((each) => ({ ...each, external: false })),
    cc: reply.recipients.cc.map((each) => ({ ...each, external: false })),
  },
});

export const rehashedInside: Reply = insideOf(rehashed);

export async function goLive(reply: Reply) {
  const read = serve(reply);
  const before = read.mock.calls.length;
  act(() =>
    emitMockLiveEvent({
      type: "reply.updated",
      resource_type: "reply",
      resource_id: reply.id,
      version: String(reply.version),
    }),
  );
  await vi.waitFor(
    () => expect(read.mock.calls.length).toBeGreaterThan(before),
    WAIT,
  );
  await act(async () => void (await read.mock.results[before]?.value));
}

export async function confirmSend(user: ReturnType<typeof userEvent.setup>) {
  const dialog = await screen.findByRole(
    "dialog",
    { name: "Send this reply outside the company?" },
    WAIT,
  );
  const send = await within(dialog).findByRole(
    "button",
    { name: /^Approve and send the reply to / },
    WAIT,
  );
  await user.click(send);
  return { dialog, send };
}

function serveInside() {
  const real = repliesService.getReply.bind(repliesService);
  return vi
    .spyOn(repliesService, "getReply")
    .mockImplementation(async (workspaceId, replyId) => {
      const got = await real(workspaceId, replyId);
      return { ...got, reply: insideOf(got.reply) };
    });
}

export async function pressApprove(variant?: string, inside = false) {
  if (variant) setReplyControls({ variants: { emailAgent: variant } });
  const sent = vi.spyOn(repliesService, "decide");
  const read = inside ? serveInside() : vi.spyOn(repliesService, "getReply");
  const user = userEvent.setup();
  renderReply();
  await user.click(await approve());
  if (!inside) await confirmSend(user);
  const call = (index: number) => {
    const [, id, body, options] = sent.mock.calls[index] ?? [];
    return { id, hash: body?.content_hash, key: options?.idempotencyKey };
  };
  return { user, sent, read, call };
}
// Test kit for F5's decisions: press "Approve and send" and confirm O6 for an external reply, serve a reply, and push a live update.
