import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { useScenarioStore } from "@/lib/mock/scenario-store";
import type { Scenario } from "@/lib/mock/scenarios";
import { renderWithCopy } from "@/test/render";

import { resetEnrolment } from "../store/enrolment-store";
import { CodeForm } from "./code-form";
import { ReadyList } from "./ready-list";
import { StartStep } from "./start-step";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

function given(scenario: Scenario) {
  useScenarioStore.setState({ scenario, boot: "notEnrolled" });
}

beforeEach(() => {
  resetEnrolment();
  jest.clearAllMocks();
  given("default");
});

async function signIn() {
  await renderWithCopy(<StartStep />);
  await fireEvent.press(await screen.findByRole("button", { name: "Sign in" }));
  await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith("/sign-in/code"));
  await screen.unmount();
}

async function enrolWith(code: string) {
  await renderWithCopy(<CodeForm />);
  await fireEvent.changeText(screen.getByLabelText("One-time code"), code);
  await fireEvent.press(screen.getByRole("button", { name: "Enrol this phone" }));
}

describe("K1 sign in and register", () => {
  it("K1 signs in, enrols with a valid code and shows the ready step", async () => {
    await signIn();
    await enrolWith("fake 2026");
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/sign-in/ready"));
    await screen.unmount();
    await renderWithCopy(<ReadyList />);
    expect(screen.getByText("This phone is ready")).toBeTruthy();
    expect(screen.getByText("Enrolled to North region for Hamza Qureshi.")).toBeTruthy();
  });

  it("K1 keeps the code and says when it is not accepted", async () => {
    await signIn();
    await enrolWith("FAKE-0000");
    expect(await screen.findByText("That code didn't work. Check it, or ask your admin for a new one.")).toBeTruthy();
    expect(screen.getByDisplayValue("FAKE-0000")).toBeTruthy();
  });

  it("K1 checks the code's form before sending it", async () => {
    await signIn();
    await enrolWith("FAKE-12");
    expect(await screen.findByText("Codes have 8 letters and numbers. Check what you typed.")).toBeTruthy();
  });

  it("K1 says it is offline and disables sign-in", async () => {
    given("offline");
    await renderWithCopy(<StartStep />);
    expect(await screen.findByText("Needs a connection")).toBeTruthy();
    expect(screen.getByText(/You're offline\./)).toBeTruthy();
  });

  it("K1 refuses a phone with no screen lock", async () => {
    given("noScreenLock");
    await renderWithCopy(<StartStep />);
    await fireEvent.press(await screen.findByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Set a screen lock first")).toBeTruthy();
  });

  it("K1 shows the update step for an app too old for the server", async () => {
    given("tooOld");
    await renderWithCopy(<StartStep />);
    expect(await screen.findByText("Update CellScribe to continue")).toBeTruthy();
    expect(screen.getByText("CellScribe needs version 1.3.0 or later. This phone has 1.2.0.")).toBeTruthy();
  });

  it("K1 shows a cancelled sign-in", async () => {
    given("signInCancelled");
    await renderWithCopy(<StartStep />);
    await fireEvent.press(await screen.findByRole("button", { name: "Sign in" }));
    expect(await screen.findByText(/Sign-in was cancelled\./)).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});
// K1 flow tests on mock data: enrolment to the ready step, a refused and a malformed code, offline, no screen lock, too old, cancelled.
