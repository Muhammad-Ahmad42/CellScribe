import { act, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { preloadTooltip } from "@/components/overlays/deferred-tooltip";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { station } from "../mocks/complaints-main";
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
const RIVERSIDE_APPROVAL = "019a8d22-3c4d-7e5f-8061-7c8d9e0f1a23";
const button = (name: string) => screen.getByRole("button", { name });

async function open(id: string) {
  renderComplaints({ search: `?complaint=${id}` });
  await screen.findByRole("heading", { level: 1 }, WAIT);
}

const banner = (start: string) =>
  shownText(
    screen
      .getAllByRole("status")
      .find((each) => shownText(each).startsWith(start)),
  );

describe("F8 shows view only and the review link", () => {
  beforeAll(async () => {
    await preloadTooltip();
  });
  beforeEach(() => setComplaintControls());

  it("shows a Reader the view-only banner and no enabled action", async () => {
    setComplaintControls({ rolePreset: "manager" });
    await open(IDS.harbour);
    expect(screen.getByText("View only.")).toBeInTheDocument();
    expect(
      screen.getByText("Ask your admin for a role that can answer complaints."),
    ).toBeInTheDocument();
    expect(button("Send for approval")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(button("Edit")).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByRole("link", { name: /Open the email run/ }),
    ).toBeInTheDocument();
  });

  it("shows Review the reply only where the approval allows a decision", async () => {
    setComplaintControls({ rolePreset: "manager" });
    await open(IDS.riverside);
    const link = await screen.findByRole("link", { name: "Review the reply" });
    expect(link.getAttribute("href")).toMatch(
      /\/email-agent\/replies\/019a8d20-1a2b-7c3d-8e4f-5a6b7c8d9e01\?from=complaints$/,
    );
  });

  it("leaves it out for someone who may not decide", async () => {
    setComplaintControls({ rolePreset: "viewer" });
    await open(IDS.riverside);
    expect(
      screen.queryByRole("link", { name: "Review the reply" }),
    ).not.toBeInTheDocument();
    expect(banner("Complaint replies")).toContain(
      "Waiting for Care lead since 07:40",
    );
  });
});

describe("F8 shows the real checking steps", () => {
  beforeEach(() => setComplaintControls());

  it("shows the four steps with their states and says each change once", async () => {
    await open(IDS.station);
    const card = screen.getByRole("region", {
      name: "Checking this complaint",
    });
    const steps = within(card).getAllByRole("listitem");
    expect(steps.map((each) => shownText(each))).toEqual([
      "Find the serving cells",
      "Check KPIs and outages",
      "Write the draft",
      "Check the figures",
    ]);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(screen.getAllByText("Checking").length).toBeGreaterThan(0);
    const read = vi.spyOn(complaintsService, "getComplaint");
    read.mockResolvedValue({
      complaint: { ...station, step: "writing_draft" },
      version: null,
    });
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: IDS.station,
        version: "approved",
      }),
    );
    expect(
      await screen.findByText("Writing the draft", {}, WAIT),
    ).toBeInTheDocument();
  });
});

describe("F8 shows its outcome states", () => {
  beforeEach(() => setComplaintControls());

  it("shows the sent complaint with its success banner and both last steps done", async () => {
    await open(IDS.hillPark);
    expect(screen.getAllByText("Approved and sent").length).toBeGreaterThan(0);
    expect(banner("Approved by")).toBe(
      "Approved by Care lead and sent at 16:06.",
    );
    const release = screen.getByRole("region", { name: "Release" });
    expect(shownText(release)).toContain("Approved");
    expect(shownText(release)).toContain("Sent");
  });

  it("shows a returned reply with the approver's reason, and keeps Edit and Send", async () => {
    setComplaintControls({ variants: { emailAgent: "complaintsReturned" } });
    await open(IDS.harbour);
    expect(banner("Returned by")).toBe(
      "Returned by Care lead: Needs a person to answer. Edit the reply and send it again.",
    );
    expect(button("Send for approval")).not.toHaveAttribute("aria-disabled");
    expect(button("Edit")).not.toHaveAttribute("aria-disabled");
  });

  it("shows a failed check with what to do", async () => {
    setComplaintControls({ variants: { emailAgent: "complaintsFailed" } });
    await open(IDS.station);
    expect(screen.getAllByText("Couldn't finish").length).toBeGreaterThan(0);
    expect(banner("CellScribe couldn't")).toBe(
      "CellScribe couldn't finish the checks. Nothing was sent. Ask your admin to run the email again.",
    );
  });

  it("shows a place that could not be matched, and checked no cells", async () => {
    setComplaintControls({
      variants: { emailAgent: "complaintsPlaceNotMatched" },
    });
    await open(IDS.harbour);
    expect(screen.getAllByText("Place not matched").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        'CellScribe couldn\'t match "near the new mall" to a cell or site, so it checked no cells. The draft says so; edit it before you send.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("No cells matched")).toBeInTheDocument();
  });

  it("shows stale data with the last file's day and time", async () => {
    setComplaintControls({ scenario: "stale" });
    await open(IDS.harbour);
    expect(
      screen.getByText(
        "The last KPI file arrived 16 Nov · 06:12; the checks may miss what happened since.",
      ),
    ).toBeInTheDocument();
  });
});

describe("F8 returns a rejected reply and handles a complaint nobody takes", () => {
  beforeEach(() => setComplaintControls());

  it("moves a complaint back to the care agent with the reason when its approval is rejected", async () => {
    await open(IDS.riverside);
    expect(screen.getAllByText("Waiting for approval").length).toBeGreaterThan(
      0,
    );
    act(() =>
      emitMockLiveEvent({
        type: "approval.decided",
        resource_type: "approval",
        resource_id: RIVERSIDE_APPROVAL,
        version: "rejected:needs_rewording",
      }),
    );
    await vi.waitFor(
      () =>
        expect(banner("Returned by")).toBe(
          "Returned by Care lead: needs rewording. Edit the reply and send it again.",
        ),
      WAIT,
    );
    expect(button("Edit")).not.toHaveAttribute("aria-disabled");
  });

  it("shows the draft already with the approver, and a manager approving, with nobody named", async () => {
    setComplaintControls({
      rolePreset: "manager",
      variants: { emailAgent: "complaintsNobodyNamed" },
    });
    await open(IDS.harbour);
    expect(screen.getAllByText("Waiting for approval").length).toBeGreaterThan(
      0,
    );
    expect(banner("Complaint replies")).toContain("a manager approves");
    expect(banner("Complaint replies")).toContain("Waiting for a manager");
  });
});
// F8's states (F8 §13, criteria 10, 12, 13 and 18): view only, the review link, the checking steps, each outcome, and a return.
