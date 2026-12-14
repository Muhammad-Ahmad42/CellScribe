import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { renderWithCopy } from "@/test/render";

import { RunTestsView } from "../components/run-tests-view";
import { finish, prepare, site0412 } from "./prepare";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

async function open(...args: Parameters<typeof prepare>) {
  prepare(...args);
  await renderWithCopy(<RunTestsView visitId={site0412} pointId={null} />);
}

afterEach(() => {
  finish();
  jest.clearAllMocks();
});

describe("K5 Run tests", () => {
  it("K5 shows the ready state at point 1", async () => {
    await open();
    expect(await screen.findByText("Point 1 of 3")).toBeTruthy();
    expect(screen.getByRole("header", { name: "Standard test" })).toBeTruthy();
    expect(screen.getByText("Ready. You're 12 m from the point.")).toBeTruthy();
    expect(screen.getAllByText("Waiting").length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText("North region speed test")).toBeTruthy();
    expect(screen.getByLabelText("Recording")).toBeTruthy();
  });

  it("K5 runs the script in order and saves each result", async () => {
    await open();
    await fireEvent.press(
      await screen.findByRole("button", { name: "Start tests" }),
    );
    expect(
      await screen.findByText(
        "Point 1 done. Go to point 2, 140 m away.",
        {},
        { timeout: 4000 },
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText("Point 1, Done")).toBeTruthy();
  });

  it("K5 shows live progress and stops a running test", async () => {
    await open("default", "standard", 200);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Start tests" }),
    );
    expect(await screen.findByText("Latency test running")).toBeTruthy();
    expect(
      await screen.findByText(/^Test 1 of 4 · point 1 of 3$/),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Stop tests" }));
    expect(await screen.findByText("Stopped by you")).toBeTruthy();
    expect(screen.getAllByText("Not run").length).toBe(3);
    expect(screen.getByRole("button", { name: "Run the rest" })).toBeTruthy();
  });

  it("K5 handles a lost signal mid-test", async () => {
    await open("default", "failedMidway");
    expect(await screen.findByText(/^Signal lost at 08:39:46\./)).toBeTruthy();
    expect(screen.getByText("Stopped · signal lost")).toBeTruthy();
    expect(
      await screen.findByText("Signal is back.", {}, { timeout: 5000 }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Run the rest" })).toBeTruthy();
  });

  it("K5 records tests with no connection", async () => {
    await open("offline");
    expect(await screen.findByText(/^No data connection\./)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Start tests" }));
    await waitFor(
      () => expect(screen.getAllByText("No connection").length).toBe(4),
      { timeout: 3000 },
    );
  });

  it("K5 warns when far from the point and blocks without a server", async () => {
    await open("default", "farFromPoint");
    expect(await screen.findByText(/^You're 80 m from point 1\./)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start tests" })).toBeEnabled();
    finish();
    await open("default", "noServer");
    expect(
      await screen.findByText(
        /^No speed-test server is set for North region\./,
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start tests" })).toBeDisabled();
  });

  it("K5 stops the session and links the radio strip to K4", async () => {
    await open();
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Open radio view/ }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(`/visits/${site0412}/radio`);
    await fireEvent.press(screen.getByRole("button", { name: "Stop session" }));
    expect(
      await screen.findByRole("header", { name: "Stop the session?" }),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getAllByRole("button", { name: "Stop session" })[0]!,
    );
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith(
        expect.stringMatching(/\/sessions\//),
      ),
    );
  });

  it("K5 shows no plan and the all-done state", async () => {
    await open("default", "noPlan");
    expect(await screen.findByText("No test plan for this visit")).toBeTruthy();
    finish();
    await open("default", "done");
    expect(
      await screen.findByText(
        "All 3 points tested. Stop the session to see the results.",
      ),
    ).toBeTruthy();
  });
});
// Tests for K5 Run tests: ready, the script in order, progress and stop, lost signal, offline, far, no server, stop session, no plan, done.
