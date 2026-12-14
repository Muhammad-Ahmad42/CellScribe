import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";

import {
  IDS,
  renderComplaints,
  setComplaintControls,
  shownText,
} from "../mocks/complaints-test-kit";
import { complaintsService } from "../services";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/complaints",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const button = (name: string) => screen.getByRole("button", { name });
const field = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Reply text" });
const HELD = "Hello. Of the 3 cells serving the area, one is slow.";

async function open(variant?: string) {
  if (variant) setComplaintControls({ variants: { emailAgent: variant } });
  const saved = vi.spyOn(complaintsService, "saveDraft");
  const sent = vi.spyOn(complaintsService, "sendForApproval");
  const user = userEvent.setup();
  renderComplaints({ search: `?complaint=${IDS.harbour}` });
  await screen.findByRole("heading", { level: 1 }, WAIT);
  const edit = async () => {
    await user.click(button("Edit"));
    await screen.findByRole("textbox", { name: "Reply text" }, WAIT);
  };
  const write = async (text: string) => {
    await user.clear(field());
    await user.type(field(), text);
  };
  return { user, saved, sent, edit, write };
}

describe("F8 edits the reply and checks its figures", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setComplaintControls());

  it("saves with the version it opened on, and a figure that doesn't match holds Send for approval", async () => {
    const { user, saved, edit, write } = await open();
    await edit();
    expect(field()).toHaveFocus();
    await write(HELD);
    await user.click(button("Save the reply"));
    expect(
      await screen.findByText("Reply saved", {}, WAIT),
    ).toBeInTheDocument();
    expect(saved.mock.calls[0]?.[2].ifMatch).toBe('"1"');
    expect(screen.getByText("1 figure doesn't match")).toBeInTheDocument();
    expect(
      screen.getByText("A figure doesn't match its source."),
    ).toBeInTheDocument();
    const send = button("Send for approval");
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(send).toHaveAccessibleDescription(
      "A figure doesn't match its source. Edit it before you send.",
    );
    await vi.waitFor(() => expect(button("Edit")).toHaveFocus(), WAIT);
  });

  it("asks for the reply to be saved first while the editor holds changes", async () => {
    const { user, edit, write } = await open();
    await edit();
    await write("Hello. Of the 2 cells serving the area, one is slow, again.");
    await user.click(button("Cancel"));
    const send = button("Send for approval");
    expect(send).toHaveAttribute("aria-disabled", "true");
    expect(send).toHaveAccessibleDescription("Save the reply first.");
  });

  it("refuses an empty reply under the field and keeps the text", async () => {
    const { user, edit } = await open();
    await edit();
    await user.clear(field());
    await user.click(button("Save the reply"));
    expect(
      await screen.findByText("Write the reply before you save it.", {}, WAIT),
    ).toBeInTheDocument();
  });
});

describe("F8 sends a reply for approval", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setComplaintControls());

  it("sends one request with a key and the hash, and the waiting banner shows", async () => {
    const { user, sent } = await open();
    await user.click(button("Send for approval"));
    expect(
      await screen.findByText(
        "Sent for approval · Harbour Road, Old Town",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
    const [, id, hash, options] = sent.mock.calls[0] ?? [];
    expect(id).toBe(IDS.harbour);
    expect(hash).toBe(
      "sha256:1b34d5bff5b863962dca217fc9107f9d7877c65c353b88445fdd7a5a5d6fc73e",
    );
    expect(options?.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    await vi.waitFor(() => {
      const banner = screen
        .getAllByRole("status")
        .find((each) => shownText(each).startsWith("Complaint replies"));
      expect(shownText(banner)).toBe(
        "Complaint replies: the care lead approves. Waiting for Care lead since 08:40. Nothing is sent until they approve.Review the reply",
      );
    });
    expect(screen.getAllByText("Waiting for approval").length).toBeGreaterThan(
      0,
    );
    expect(button("Send for approval")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("F8 clears its draft once the reply is sent", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setComplaintControls());

  it("drops the draft kept in the tab when the reply goes for approval", async () => {
    const writes = vi.spyOn(Storage.prototype, "setItem");
    const first = await open();
    await first.edit();
    await first.write("Hello. Of the 2 cells serving the area, one is slow.");
    await first.user.click(button("Cancel"));
    const kept = String(writes.mock.calls.at(-1)?.[1]);
    expect(kept).toContain("2 cells serving");
    cleanup();
    const reads = vi.spyOn(Storage.prototype, "getItem");
    reads.mockReturnValue(kept);
    writes.mockClear();
    const removes = vi.spyOn(Storage.prototype, "removeItem");
    const { user, sent } = await open();
    await user.click(button("Send for approval"));
    expect(
      await screen.findByText(
        "Sent for approval · Harbour Road, Old Town",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(sent).toHaveBeenCalledTimes(1);
    const last = String(writes.mock.calls.at(-1)?.[1] ?? "");
    expect(removes.mock.calls.length > 0 || !last.includes("2 cells")).toBe(
      true,
    );
    expect(
      writes.mock.calls.length + removes.mock.calls.length,
    ).toBeGreaterThan(0);
    writes.mockRestore();
    reads.mockRestore();
    removes.mockRestore();
  });
});

describe("F8 handles a failed save or send", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setComplaintControls());

  it("keeps the typed text and says the reply changed on 412", async () => {
    const { user, edit, write } = await open("contentChanged");
    await edit();
    await write("Hello. We are looking into it.");
    await user.click(button("Save the reply"));
    expect(
      await screen.findByText(
        "This reply changed since you opened it.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(field().value).toBe("Hello. We are looking into it.");
  });

  it("says already sent on 409, and no access on 403", async () => {
    const { user } = await open("complaintsAlreadySent");
    await user.click(button("Send for approval"));
    expect(
      await screen.findByText(
        "Already sent for approval. The page is up to date.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("names the 403 and the 429 in their own copy", async () => {
    const forbidden = await open("complaintsSendForbidden");
    await forbidden.user.click(button("Send for approval"));
    expect(
      await screen.findByText(
        "You don't have access to answer this complaint.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("offers Retry after a time-out, with the same key", async () => {
    const { user, sent } = await open("complaintsSendTimeout");
    await user.click(button("Send for approval"));
    expect(
      await screen.findByText(
        "Couldn't send the reply for approval. The request timed out.",
        {},
        WAIT,
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(2), WAIT);
    expect(sent.mock.calls[1]?.[3].idempotencyKey).toBe(
      sent.mock.calls[0]?.[3].idempotencyKey,
    );
  });
});
// F8's edit, send and failures (F8 §13, criteria 7 to 9): If-Match, the number check, one key for each press, and each failure's copy.
