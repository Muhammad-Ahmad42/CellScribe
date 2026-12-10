import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";

import {
  DAILY,
  HELD,
  heading,
  renderRun,
  SEND_FAILED,
  setRunControls,
  shownText,
} from "../mocks/run-test-kit";
import { agentRunsService, repliesService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/emails/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const page = () => shownText(document.body);
const seen = (part: string) =>
  vi.waitFor(() => expect(page()).toContain(part), WAIT);
const ADMIN = { rolePreset: "workspace_admin" };

describe("F3 · Email run", () => {
  beforeEach(() => setRunControls());

  it("F3 shows one email from start to end", async () => {
    renderRun(DAILY);
    for (const title of [
      "Gate checks",
      "Type and fields",
      "Tools run",
      "Draft reply",
      "Release and delivery",
      "Steps",
      "This run",
    ]) {
      expect(await heading(title)).toBeTruthy();
    }
    await seen("Sent on its own at 06:41.");
    expect(page()).toContain(
      "A routine internal reply to the Optimisation team",
    );
    expect(page()).toContain("18 of 18 figures match");
    expect(page()).toContain("Busy hour: no hourly data in these files");
  });

  it("F3 composes the steps from the message and the run", async () => {
    renderRun(DAILY);
    const steps = await screen.findByRole("list", { name: "Steps" }, WAIT);
    const items = within(steps).getAllByRole("listitem");
    expect(items).toHaveLength(11);
    expect(shownText(items[0])).toContain("Received");
    expect(shownText(items[1])).toContain("Gate checks");
    expect(shownText(items[1])).toContain("Done · 06:12");
  });

  it("F3 shows an email held at the gate", async () => {
    renderRun(HELD);
    await seen("Held in quarantine at 06:12.");
    expect(
      screen.getAllByRole("link", { name: "Open in quarantine" }),
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Draft reply" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "This run" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Audit entries" })).toBeNull();
    expect(page()).toContain("shows only in quarantine");
  });

  it("F3 keeps a held email's subject out of the document title", async () => {
    renderRun(HELD);
    await seen("Held in quarantine at 06:12.");
    await vi.waitFor(() =>
      expect(document.title).toBe("Held email · CellScribe"),
    );
    expect(document.title).not.toContain("Account statement");
  });

  it("F3 runs an email again", async () => {
    setRunControls(ADMIN);
    const user = userEvent.setup();
    const rerun = vi.spyOn(agentRunsService, "rerun");
    renderRun(SEND_FAILED);
    await seen("Delivery failed after 3 tries");
    await user.click(await screen.findByRole("button", { name: "Run again" }));
    expect(rerun).toHaveBeenCalledTimes(1);
    expect(rerun.mock.calls[0]?.[2]?.idempotencyKey).toBeTruthy();
    await vi.waitFor(() => {
      expect(shownText(screen.getByText("Attempt").closest("div"))).toContain(
        "2",
      );
    }, WAIT);
    expect(screen.queryByRole("button", { name: "Run again" })).toBeNull();
  });

  it("F3 shows each outcome", async () => {
    setRunControls({ ...ADMIN, variants: { emailAgent: "runStepFailed" } });
    renderRun(DAILY);
    await seen("Nothing was sent; the step says why.");
    expect(
      await screen.findByRole("button", { name: "Run again" }),
    ).toBeTruthy();
  });

  it("F3 shows who must approve and posts one decision", async () => {
    setRunControls({ variants: { emailAgent: "analysisHeld" } });
    const decide = vi.spyOn(repliesService, "decide");
    const user = userEvent.setup();
    renderRun(DAILY);
    await seen("You are the named approver");
    await user.click(
      await screen.findByRole("button", { name: /Approve and send/ }),
    );
    expect(decide).toHaveBeenCalledTimes(1);
    expect(decide.mock.calls[0]?.[3]?.idempotencyKey).toBeTruthy();
    expect(decide.mock.calls[0]?.[2]?.content_hash).toContain("sha256:");
  });

  it("F3 handles a failed decision", async () => {
    setRunControls({ variants: { emailAgent: "analysisHeld" } });
    vi.spyOn(repliesService, "decide").mockRejectedValue(
      appError("conflict", { status: 409, title: "Already decided" }),
    );
    const user = userEvent.setup();
    renderRun(DAILY);
    await user.click(
      await screen.findByRole("button", { name: /Approve and send/ }),
    );
    await seen("Someone already decided this reply");
  });
});
// F3's screen tests (F3 §13): the page start to end, its steps, a held email, run again, an outcome, a decision and a failed one.
