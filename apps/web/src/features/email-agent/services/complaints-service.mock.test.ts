import { beforeEach, describe, expect, it } from "vitest";

import { playedMockEvents } from "@/lib/realtime/mocks";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { setComplaintControls } from "../mocks/complaints-test-kit";
import { complaintsService } from "../services";

const WS = NORTH.id;
const HARBOUR = "019a8d28-9c0d-7e1f-8a2b-3c4d5e6f7a01";
const CANAL = "019a8d30-1b2c-7d3e-8f4a-5b6c7d8e9f01";
const key = () => crypto.randomUUID();

const list = () => complaintsService.listComplaints(WS, {});
const edit = (text: string, ifMatch: string | null = '"1"') =>
  complaintsService.saveDraft(
    WS,
    {
      complaintId: HARBOUR,
      replyId: "019a8d29-0d1e-7f2a-9b3c-4d5e6f7a8b01",
      body: text,
    },
    { idempotencyKey: key(), ifMatch },
  );

describe("F8 lists the complaints assigned to the care agent", () => {
  beforeEach(() => setComplaintControls());

  it("answers the care agent's four, in order, with their actions", async () => {
    const page = await list();
    expect(page.scope).toBe("assigned");
    expect(page.total).toBe(4);
    expect(page.data.map((each) => each.label)).toEqual([
      "Harbour Road, Old Town",
      "Station Square",
      "Sector 7, Riverside",
      "Hill Park",
    ]);
    expect(page.data.map((each) => each.state)).toEqual([
      "needs_reply",
      "checking",
      "waiting_for_approval",
      "sent",
    ]);
    expect(page.data[0]?.allowed_actions).toEqual([
      "reply",
      "send_for_approval",
    ]);
    expect(page.data[2]?.withheld_actions[0]?.code).toBe("already_sent");
    expect(page.approver_label).toBe("Care lead");
  });

  it("answers a Reader all six, with no action and the roles that hold it", async () => {
    setComplaintControls({ rolePreset: "manager" });
    const page = await list();
    expect(page.scope).toBe("all");
    expect(page.total).toBe(6);
    expect(page.data.every((each) => each.allowed_actions.length === 0)).toBe(
      true,
    );
    const held = page.data[0]?.withheld_actions[0];
    expect(held?.code).toBe("missing_capability");
    expect(held?.required_roles.length).toBeGreaterThan(0);
  });

  it("pages at the limit with a cursor, for sixty", async () => {
    setComplaintControls({
      rolePreset: "manager",
      variants: { emailAgent: "complaintsLong" },
    });
    const first = await complaintsService.listComplaints(WS, { limit: 50 });
    expect(first.data).toHaveLength(50);
    expect(first.next_cursor).toBe("50");
    const rest = await complaintsService.listComplaints(WS, {
      limit: 50,
      cursor: first.next_cursor ?? undefined,
    });
    expect(rest.data).toHaveLength(10);
    expect(rest.next_cursor).toBeNull();
  });
});

describe("F8 hides complaints not assigned to the care agent", () => {
  beforeEach(() => setComplaintControls());

  it("answers 404 for another's complaint, as for an unknown one", async () => {
    await expect(
      complaintsService.getComplaint(WS, CANAL),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      complaintsService.getComplaint(
        WS,
        "019a8d28-0000-7000-8000-000000000000",
      ),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("sends cell figures only to a caller who reads KPIs", async () => {
    setComplaintControls({ rolePreset: "manager" });
    const manager = await complaintsService.getComplaint(WS, HARBOUR);
    expect(manager.complaint.cells[0]?.figures?.[0]?.value).toBe(51.5);
    setComplaintControls({ rolePreset: "care_agent" });
    const care = await complaintsService.getComplaint(WS, HARBOUR);
    expect(care.complaint.cells).toHaveLength(2);
    for (const cell of care.complaint.cells) {
      expect("figures" in cell).toBe(false);
    }
  });
});

describe("F8 edits the reply and checks its figures", () => {
  beforeEach(() => setComplaintControls());

  it("saves with If-Match, bumps the version and runs the number check again", async () => {
    const saved = await edit(
      "Hello. Of the 2 cells serving the area, one is slow.",
    );
    expect(saved.version).toBe('"2"');
    expect(saved.complaint.draft?.number_check).toMatchObject({
      matched: 1,
      total: 1,
    });
    expect(saved.complaint.draft?.written_by.kind).toBe("person");
  });

  it("holds Send for approval while a figure doesn't match", async () => {
    const saved = await edit(
      "Hello. Of the 3 cells serving the area, one is slow.",
    );
    expect(saved.complaint.draft?.number_check.mismatches).toHaveLength(1);
    expect(saved.complaint.allowed_actions).toEqual(["reply"]);
    expect(saved.complaint.withheld_actions[0]?.code).toBe("figure_held");
  });

  it("refuses a stale version with 412 and an empty text with 422", async () => {
    await expect(edit("Hello.", '"7"')).rejects.toMatchObject({ status: 412 });
    await expect(edit("   ")).rejects.toMatchObject({ status: 422 });
  });
});

describe("F8 sends a reply for approval", () => {
  beforeEach(() => setComplaintControls());
  const hash = async () =>
    (await complaintsService.getComplaint(WS, HARBOUR)).complaint.draft
      ?.content_hash ?? "";

  it("moves the complaint to waiting, raises approval.requested, and refuses a second send", async () => {
    const approval = await complaintsService.sendForApproval(
      WS,
      HARBOUR,
      await hash(),
      { idempotencyKey: key() },
    );
    expect(approval.status).toBe("pending");
    const after = await complaintsService.getComplaint(WS, HARBOUR);
    expect(after.complaint.state).toBe("waiting_for_approval");
    expect(after.complaint.steps.some((step) => step.state === "current")).toBe(
      true,
    );
    expect(
      playedMockEvents("approval.requested").some(
        (event) => event.resource_id === approval.id,
      ),
    ).toBe(true);
    await expect(
      complaintsService.sendForApproval(WS, HARBOUR, await hash(), {
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("answers a repeated key with the first answer, and a stale hash with 412", async () => {
    const idempotencyKey = key();
    const current = await hash();
    const first = await complaintsService.sendForApproval(
      WS,
      HARBOUR,
      current,
      {
        idempotencyKey,
      },
    );
    const again = await complaintsService.sendForApproval(
      WS,
      HARBOUR,
      current,
      {
        idempotencyKey,
      },
    );
    expect(again).toEqual(first);
    setComplaintControls();
    await expect(
      complaintsService.sendForApproval(WS, HARBOUR, "sha256:old", {
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ status: 412 });
  });
});
// F8's mock complaints service (F8 §6.1): the care agent's list and order, the Readers' list, a hidden complaint, an edit, and a send.
