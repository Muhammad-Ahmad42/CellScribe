import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  IDS,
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
const open = async (id = IDS.harbour) => {
  const view = renderComplaints({ search: `?complaint=${id}` });
  await screen.findByRole("heading", { level: 1 }, WAIT);
  return view;
};
const region = (name: string) => screen.getByRole("region", { name });

describe("F8 opens a complaint from its link", () => {
  beforeEach(() => setComplaintControls());

  it("shows the place as the title, its state, the meta line and the crumbs", async () => {
    await open();
    expect(
      screen.getByRole("heading", { level: 1, name: "Harbour Road, Old Town" }),
    ).toBeInTheDocument();
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(shownText(crumbs)).toBe(
      "Email agent/Complaints/Harbour Road, Old Town",
    );
    expect(screen.getAllByText("Draft ready").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        "Customer complaint · type confidence 91% · received Today 07:58",
      ),
    ).toBeInTheDocument();
    const run = screen.getByRole("button", { name: "Open the email run" });
    expect(run).toHaveAttribute("aria-disabled", "true");
  });

  it("shows the release banner with the rule and that nothing is sent", async () => {
    await open();
    const banner = screen
      .getAllByRole("status")
      .find((each) => shownText(each).startsWith("Complaint replies"));
    expect(shownText(banner)).toBe(
      "Complaint replies: the care lead approves. Nothing is sent until they approve.",
    );
  });
});

describe("F8 shows the masked complaint as text", () => {
  beforeEach(() => setComplaintControls());

  it("shows the forwarder, the masked subject and text, and its checks, with no way to unmask", async () => {
    await open();
    const message = screen.getByRole("article", {
      name: "Fwd: Complaint, slow mobile data",
    });
    expect(within(message).getByText("Care desk")).toBeInTheDocument();
    expect(
      within(message).getByText("care.desk@example.com"),
    ).toBeInTheDocument();
    expect(shownText(message)).toContain(
      "Customer [name] on [phone number] says mobile data has been slow every evening",
    );
    expect(
      within(message).getByText("Customer details masked"),
    ).toBeInTheDocument();
    expect(within(message).getByText("No attachments")).toBeInTheDocument();
    expect(message.querySelector("iframe, img, a, button")).toBeNull();
  });
});

describe("F8 shows the place, the cells and the checks", () => {
  beforeEach(() => setComplaintControls());

  it("shows the place and time, the cells, and where outages were looked for", async () => {
    await open();
    const place = region("Place and time");
    expect(shownText(place)).toBe(
      "Place and timePlaceHarbour Road, Old TownMatchedCells serving the placeWhen15 to 18 Nov 2026 · eveningsChecked15 to 17 Nov",
    );
    const cells = region("Serving cells");
    expect(within(cells).getByText("NR_0412_2")).toBeInTheDocument();
    expect(within(cells).getByText("site 0412 · sector 2")).toBeInTheDocument();
    expect(within(cells).getByText("Below normal")).toBeInTheDocument();
    expect(within(cells).getByText("Normal")).toBeInTheDocument();
    expect(
      within(cells).getByText(
        "Outages: checked from the KPI files; alarm data isn't connected.",
      ),
    ).toBeInTheDocument();
    const found = region("What CellScribe found");
    expect(
      within(found).getByText("Degraded at that time"),
    ).toBeInTheDocument();
    expect(
      within(found).getByText("Checked 15 to 17 Nov · 2 cells"),
    ).toBeInTheDocument();
  });

  it("marks the missing day and says what the files cannot confirm", async () => {
    await open();
    expect(
      screen.getByText(
        "No KPI data for 18 Nov yet; the checks cover 15 to 17 Nov.",
      ),
    ).toBeInTheDocument();
    const found = region("What CellScribe found");
    expect(within(found).getByText("Not enough data")).toBeInTheDocument();
    expect(
      within(found).getByText(
        "CellScribe has daily figures only, so it can't confirm a pattern at a time of day.",
      ),
    ).toBeInTheDocument();
  });
});

describe("F8 shows figures only when the API sends them", () => {
  beforeEach(() => setComplaintControls());

  it("shows none to a care agent, and with their units to a Manager", async () => {
    const care = await open();
    expect(screen.queryByText(/51\.5%/)).not.toBeInTheDocument();
    care.unmount();
    setComplaintControls({ rolePreset: "manager" });
    await open();
    const cells = region("Serving cells");
    expect(
      within(cells).getByText("PSCell change success · 17 Nov"),
    ).toBeInTheDocument();
    expect(
      within(cells).getByText("51.5% against 74.5% normal"),
    ).toBeInTheDocument();
  });
});

describe("F8 hides complaints not assigned to the care agent", () => {
  beforeEach(() => setComplaintControls());

  const shown = async (id: string) => {
    const view = renderComplaints({ search: `?complaint=${id}` });
    const title = await screen.findByText("Page not found", {}, WAIT);
    const text = shownText(title.closest("main, section, div"));
    view.unmount();
    return text;
  };

  it("shows the same page as for a complaint that does not exist", async () => {
    const another = await shown("019a8d30-1b2c-7d3e-8f4a-5b6c7d8e9f01");
    const unknown = await shown("019a8d28-0000-7000-8000-000000000000");
    expect(another).toBe(unknown);
    expect(another).not.toContain("Canal Street");
  });
});

describe("F8 keeps complaint details out of titles and reports", () => {
  beforeEach(() => setComplaintControls());

  it("leaves the title alone, holds only an ID in the address and writes nothing to the console", async () => {
    const spies = (["log", "warn", "error"] as const).map((name) =>
      vi.spyOn(console, name),
    );
    const urls: string[] = [];
    renderComplaints({
      search: `?complaint=${IDS.harbour}`,
      onUrlUpdate: ({ queryString }) => urls.push(queryString),
    });
    await screen.findByRole("heading", { level: 1 }, WAIT);
    expect(document.title).not.toContain("Harbour");
    expect(urls.join("")).not.toContain("Harbour");
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
// F8's complaint view (F8 §13, criteria 2 to 6, 11 and 15): the link, the masked text, the checks, the figures, a hidden one and the title.
