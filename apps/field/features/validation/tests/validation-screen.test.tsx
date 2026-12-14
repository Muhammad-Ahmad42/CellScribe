import { act, fireEvent, screen } from "@testing-library/react-native";

import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { deviceSessionFixtures } from "@/lib/session/mocks/device-session.fixtures";
import { useSessionStore } from "@/lib/session/session-store";
import { renderWithCopy } from "@/test/render";

import { ValidationScreen } from "../components/validation-screen";
import {
  validationVisitId as visitId,
  type ValidationFixture,
} from "../mocks/validation.fixtures";
import {
  resetValidationMock,
  seedValidationMock,
} from "../services/validation-service.mock";
import { useValidationStore } from "../store/validation-store";

const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

async function open(scenario: Scenario, fixture?: ValidationFixture) {
  useScenarioStore.setState({ scenario, boot: "enrolled" });
  if (fixture) seedValidationMock(fixture);
  await renderWithCopy(<ValidationScreen visitId={visitId} />);
  await screen.findByText(/Change validation|no change|Couldn't open/);
}

beforeEach(() => {
  resetValidationMock();
  useValidationStore.getState().reset();
  useSessionStore.setState({ session: deviceSessionFixtures.enrolled });
  jest.clearAllMocks();
});

describe("K7 Change validation", () => {
  it("K7 shows the baseline at the same points and runs the validation there", async () => {
    await open("default");
    expect(screen.getByText("Site 0174 · CR-2291")).toBeTruthy();
    expect(screen.getByLabelText("Verdict: Not run yet")).toBeTruthy();
    expect(
      screen.getByText(
        "The change was done on 18 Nov · 07:00. Run the same tests at the same 4 points.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("3 days, to 21 Nov · 07:00")).toBeTruthy();
    expect(
      screen.getByLabelText(
        "Download at point 1: before 96.4 megabits per second, after not run yet",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "17 Nov 2026 · 15:10 · Hamza Qureshi · Pixel 8 · Android 14",
      ),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Run the validation" }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(`/visits/${visitId}/tests`);
  });

  it("K7 shows its own results without judging them", async () => {
    await open("default", "waitingForSync");
    expect(screen.getByLabelText("Verdict: Waiting for sync")).toBeTruthy();
    expect(
      screen.getByLabelText(
        "Download at point 1: before 96.4 megabits per second, after 182 megabits per second",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("18 Nov · 14:05 to 14:48 · Saved on the phone"),
    ).toBeTruthy();
    expect(screen.queryByText(/Change \+/)).toBeNull();
    expect(
      screen.queryByRole("button", { name: "View the verdict" }),
    ).toBeNull();
  });

  it("K7 shows each state before the verdict", async () => {
    await open("default", "waitingForWindow");
    expect(
      screen.getByText(
        /It judges this change when its window closes on 21 Nov · 07:00 Asia\/Riyadh\./,
      ),
    ).toBeTruthy();
    await screen.unmount();
    await open("default", "checking");
    expect(screen.getByLabelText("Verdict: Checking")).toBeTruthy();
    await screen.unmount();
    await open("default", "baselinePhase");
    expect(
      screen.getByText(/Record the baseline on the visit first\./),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Back to the visit" }),
    );
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it("K7 shows a passed and a failed verdict and opens the verdict sheet", async () => {
    await open("default", "pass");
    expect(
      screen.getByText(
        "Judged 21 Nov 2026 · 07:05. Your field results joined the verdict.",
      ),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "View the verdict" }),
    );
    expect(
      screen.getByText("PSCell change success · 74.5% to 92.0% · Improved"),
    ).toBeTruthy();
    expect(
      screen.getByText("Before 96.4 Mbps · After 182 Mbps · Change +85.6 Mbps"),
    ).toBeTruthy();
    await screen.unmount();
    await open("default", "fail");
    expect(screen.getByLabelText("Verdict: Failed")).toBeTruthy();
    expect(screen.getByText(/This change failed\./)).toBeTruthy();
  });

  it("K7 shows not enough data and the not linked state", async () => {
    await open("default", "notEnoughData");
    expect(
      screen.getByText(
        "Too few samples to judge, so CellScribe does not guess.",
      ),
    ).toBeTruthy();
    await screen.unmount();
    await open("empty");
    expect(
      screen.getByText("This visit has no change to validate"),
    ).toBeTruthy();
  });

  it("K7 explains offline, partial, error and view-only states", async () => {
    await open("offline");
    expect(
      screen.getByText(/The verdict needs a connection to CellScribe\./),
    ).toBeTruthy();
    expect(
      screen.getByText("Verdict as of 14:52. It may have changed since."),
    ).toBeTruthy();
    await screen.unmount();
    await open("partial");
    expect(screen.getByText(/No baseline for this change\./)).toBeTruthy();
    await screen.unmount();
    await open("error");
    expect(await screen.findByText("Couldn't load the verdict")).toBeTruthy();
    await screen.unmount();
    await open("noPermission");
    expect(screen.getByText(/View only\./)).toBeTruthy();
    const run = screen.getByRole("button", { name: "Run the validation" });
    expect(run.props.accessibilityState).toMatchObject({ disabled: true });
    expect(
      screen.getByText("Couldn't show the verdict. Your role can't read it."),
    ).toBeTruthy();
  });
  it("K7 says the verdict needs a connection when refreshed offline", async () => {
    await open("offline");
    await act(() => useValidationStore.getState().refresh());
    expect(
      await screen.findByText("Offline. The verdict needs a connection."),
    ).toBeTruthy();
  });
});
// K7 tests on mock data: the baseline, each state before and after the verdict, the verdict sheet, and the offline and error states.
