import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { renderWithCopy } from "@/test/render";

import { visitIds, type VisitsFixture } from "../mocks/visits.fixtures";
import {
  resetVisitsMock,
  seedVisitsMock,
} from "../services/visits-service.mock";
import { useVisitDetailStore } from "../store/visit-detail-store";
import { useVisitsStore } from "../store/visits-store";
import { VisitScreen } from "../components/visit-screen";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

async function open(
  visitId: string,
  scenario: Scenario = "default",
  fixture?: VisitsFixture,
) {
  useScenarioStore.setState({ scenario, boot: "enrolled" });
  if (fixture) seedVisitsMock(fixture);
  await renderWithCopy(<VisitScreen visitId={visitId} />);
}

beforeEach(() => {
  resetVisitsMock();
  useVisitsStore.getState().reset();
  useVisitDetailStore.getState().reset();
  jest.clearAllMocks();
});

describe("K3 Visit", () => {
  it("K3 shows the site, cells, open issue, points and plan", async () => {
    await open(visitIds.site0412);
    expect(
      await screen.findByRole("header", { name: "Visit · site 0412" }),
    ).toBeTruthy();
    expect(screen.getByText("Due today 09:30 · 3 cells")).toBeTruthy();
    expect(screen.getByLabelText("Critical")).toBeTruthy();
    expect(
      screen.getByText(
        "Open issue: PSCell change success. Second day below normal on a busy cell, 17 Nov.",
      ),
    ).toBeTruthy();
    expect(screen.getAllByText("Not tested")).toHaveLength(3);
    expect(
      screen.getByText("Download, upload, latency, web page load"),
    ).toBeTruthy();
    expect(screen.getByText("No tests yet.")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Start the tests" }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      `/visits/${visitIds.site0412}/tests`,
    );
  });

  it("K3 shows the complaint behind a visit", async () => {
    await open(visitIds.site0388);
    expect(await screen.findByText("Canal Street")).toBeTruthy();
    expect(
      screen.getByText("Slow mobile data in the evenings, 15 to 17 Nov"),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Received 17 Nov · 16:45. Customer details are not shown.",
      ),
    ).toBeTruthy();
  });

  it("K3 shows the change behind a visit and opens the validation", async () => {
    await open(visitIds.site0174);
    expect(
      await screen.findByText("CR-2291 · made 18 Nov · 07:00"),
    ).toBeTruthy();
    expect(
      screen.getByText("17 Nov · 15:10 at 4 points, by Hamza Qureshi"),
    ).toBeTruthy();
    expect(screen.getByText("The baseline's 4 points")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Run the validation" }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      `/visits/${visitIds.site0174}/validation`,
    );
  });

  it("K3 shows its states", async () => {
    await open(visitIds.site0174, "partial");
    expect(
      await screen.findByText("Points download with the test plan."),
    ).toBeTruthy();
    expect(
      screen.getAllByText("The test plan hasn't downloaded.").length,
    ).toBeGreaterThan(0);
    await screen.unmount();
    await open(visitIds.site0412, "noPermission");
    expect(
      await screen.findByText("Your role can't record tests. Ask your admin."),
    ).toBeTruthy();
    await screen.unmount();
    await open(visitIds.site0412, "empty");
    expect(
      await screen.findByText("This visit isn't assigned to you anymore"),
    ).toBeTruthy();
    await screen.unmount();
    await open(visitIds.site0412, "error");
    expect(await screen.findByText("Couldn't open this visit")).toBeTruthy();
  });

  it("K3 finishes a visit, asking first when a point is untested", async () => {
    await open(visitIds.site0412, "default", "inProgress");
    expect(await screen.findByText("Tested 08:12")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Finish visit" }));
    expect(
      await screen.findByText(/1 point has no results: Point 3\./),
    ).toBeTruthy();
    const confirm = screen.getAllByRole("button", { name: "Finish visit" });
    const [inSheet] = confirm;
    if (inSheet) await fireEvent.press(inSheet);
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(useVisitsStore.getState().notice).toEqual({
      kind: "finished",
      site: "0412",
    });
  });
});
// K3 tests on mock data: the issue, complaint and change visits, the start and validation links, its states, and finishing.
