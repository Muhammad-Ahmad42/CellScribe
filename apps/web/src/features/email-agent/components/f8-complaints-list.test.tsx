import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";

import {
  renderComplaints,
  setComplaintControls,
  shownText,
} from "../mocks/complaints-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/complaints",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

const card = async (place: string) =>
  (await screen.findByRole("article", { name: place }, WAIT)) as HTMLElement;

describe("F8 lists the complaints assigned to the care agent", () => {
  beforeEach(() => setComplaintControls());

  it("shows the title, the count, the zone and each card's state, place, meta and verdict", async () => {
    renderComplaints();
    expect(
      await screen.findByRole(
        "heading",
        { level: 1, name: "Complaints" },
        WAIT,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Complaints assigned to you, with what CellScribe found and a draft reply",
      ),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Complaints · 4" }, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Times in Asia/Riyadh · UTC+03:00"),
    ).toBeInTheDocument();
    const harbour = await card("Harbour Road, Old Town");
    expect(shownText(harbour)).toBe(
      "ComplaintDraft readyHarbour Road, Old TownReceived 07:58 · from Care desk · assigned to youVerdictDegraded at that timeOpen",
    );
    const articles = screen
      .getAllByRole("article")
      .map((each) => shownText(each));
    expect(articles).toHaveLength(4);
    expect(articles[2]).toContain("Waiting for approval");
    expect(articles[3]).toContain("Approved and sent");
  });

  it("shows the step a complaint is checking at, where the verdict goes", async () => {
    renderComplaints();
    const square = await card("Station Square");
    expect(within(square).getByText("Checking")).toBeInTheDocument();
    expect(
      within(square).getByText("Check KPIs and outages"),
    ).toBeInTheDocument();
  });

  it("links each card to its own complaint through the address", async () => {
    renderComplaints();
    const harbour = await card("Harbour Road, Old Town");
    const link = within(harbour).getByRole("link", {
      name: "Harbour Road, Old Town",
    });
    expect(link.getAttribute("href")).toMatch(
      /\/email-agent\/complaints\?complaint=019a8d28-9c0d-7e1f-8a2b-3c4d5e6f7a01$/,
    );
    expect(
      within(harbour).getByRole("link", {
        name: "Open the complaint from Harbour Road, Old Town",
      }),
    ).toBeInTheDocument();
  });

  it("explains how complaints are handled, with who approves", async () => {
    renderComplaints();
    const side = await screen.findByRole(
      "complementary",
      { name: "How complaints are handled" },
      WAIT,
    );
    expect(shownText(side)).toBe(
      "How complaints are handledSet by your workspace adminCustomer detailsNames and numbers maskedPlaceMatched to the cells serving itChecksKPIs and outages, from the KPI filesRepliesCare lead approvesNothing goes back to the sender until the reply is approved.",
    );
  });

  it("shows a Reader every complaint, with who each is assigned to", async () => {
    setComplaintControls({ rolePreset: "manager" });
    renderComplaints();
    expect(
      await screen.findByRole("heading", { name: "Complaints · 6" }, WAIT),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Complaints the email agent is handling, with what CellScribe found and a draft reply",
      ),
    ).toBeInTheDocument();
    expect(shownText(await card("Canal Street"))).toContain(
      "assigned to Sam Example",
    );
    expect(shownText(await card("Old Fort Gate"))).toContain("not assigned");
  });

  it("says a manager approves, where nobody is named to take complaints", async () => {
    setComplaintControls({
      rolePreset: "manager",
      variants: { emailAgent: "complaintsNobodyNamed" },
    });
    renderComplaints();
    expect(
      await screen.findByText("A manager approves", {}, WAIT),
    ).toBeInTheDocument();
    expect(shownText(await card("Harbour Road, Old Town"))).toContain(
      "not assigned",
    );
  });
});

describe("F8 shows its empty and error states", () => {
  beforeEach(() => setComplaintControls());

  it("says no complaints are assigned to a care agent, and none yet to a Reader", async () => {
    setComplaintControls({ scenario: "empty" });
    const care = renderComplaints();
    expect(
      await screen.findByText("No complaints assigned to you", {}, WAIT),
    ).toBeInTheDocument();
    care.unmount();
    setComplaintControls({ scenario: "empty", rolePreset: "manager" });
    renderComplaints();
    expect(
      await screen.findByText("No complaints yet", {}, WAIT),
    ).toBeInTheDocument();
  });

  it("names the failure, says nothing was lost, and offers Retry", async () => {
    setMockControls({ scenario: "error" });
    renderComplaints();
    expect(
      await screen.findByText("Couldn't load complaints", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText(/Nothing was lost/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("shows more complaints at the foot of a long list", async () => {
    setComplaintControls({
      rolePreset: "manager",
      variants: { emailAgent: "complaintsLong" },
    });
    renderComplaints();
    const more = await screen.findByRole(
      "button",
      { name: "Show more complaints" },
      WAIT,
    );
    expect(screen.getAllByRole("article")).toHaveLength(50);
    more.click();
    await vi.waitFor(
      () => expect(screen.getAllByRole("article")).toHaveLength(60),
      WAIT,
    );
  });
});
// F8's list, empty and error states (F8 §13, criteria 1 and 14): the care agent's cards, a Reader's, and each state's copy.
