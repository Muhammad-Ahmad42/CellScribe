import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithCopy } from "@/test/render";

import { TestResultView } from "../components/test-result-view";
import { finish, prepare, site0412 } from "./prepare";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

const running = "019a9b20-1a2b-7c3d-8e4f-5a6b7c8d9e01";

async function open(sessionId: string, ...args: Parameters<typeof prepare>) {
  prepare(...args);
  await renderWithCopy(
    <TestResultView visitId={site0412} sessionId={sessionId} />,
  );
}

afterEach(() => {
  finish();
  jest.clearAllMocks();
});

describe("K6 Test result", () => {
  it("K6 shows each point's results with units and the radio at the same moment", async () => {
    await open(running, "default", "done");
    expect(await screen.findByRole("header", { name: "Results" })).toBeTruthy();
    expect(screen.getByText("Not saved yet")).toBeTruthy();
    expect(screen.getByText("Site 0412")).toBeTruthy();
    expect(screen.getByText("Standard test · 3 points")).toBeTruthy();
    expect(screen.getByText("Pixel 8 · Android 14")).toBeTruthy();
    expect(
      screen.getByLabelText("Download, 236 megabits per second"),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Latency, 18 milliseconds, jitter 4 ms"),
    ).toBeTruthy();
    expect(
      screen.getByText("RSRP \u221288 dBm · RSRQ \u221211 dB · SINR 14 dB"),
    ).toBeTruthy();
    expect(
      screen.getByText("Handover during the test: NR_0412_2 to NR_0412_3"),
    ).toBeTruthy();
    expect(
      screen.getByText("08:04 · ±6 m · 4 m from the planned point"),
    ).toBeTruthy();
  });

  it("K6 explains a test that stopped", async () => {
    await open(running, "default", "failedMidway");
    expect(await screen.findByText(/^Point 2 is incomplete\./)).toBeTruthy();
    expect(screen.getByText("Stopped · signal lost at 08:39:46")).toBeTruthy();
    expect(screen.getAllByText("Not run").length).toBe(2);
    await fireEvent.press(
      screen.getByRole("button", { name: "Run again at this point" }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith(
      `/visits/${site0412}/tests?point=point-0412-2`,
    );
  });

  it("K6 saves results offline", async () => {
    await open(running, "offline", "done");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Save results" }),
    );
    expect(await screen.findByText("Saved on the phone")).toBeTruthy();
    expect(screen.getByLabelText("Syncs when back online")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Back to the visit" }),
    ).toBeTruthy();
  });

  it("K6 shows a synced session", async () => {
    await open(running, "default", "done");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Save results" }),
    );
    expect(await screen.findByLabelText("Syncing")).toBeTruthy();
    expect(
      await screen.findByText(/^Synced at \d\d:\d\d$/, {}, { timeout: 3000 }),
    ).toBeTruthy();
  });

  it("K6 keeps a replaced result and explains a refused upload", async () => {
    await open(running, "default", "replaced");
    expect(
      await screen.findByText("1 earlier result, replaced by a rerun"),
    ).toBeTruthy();
    finish();
    await open(running, "default", "uploadFailed");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Save results" }),
    );
    expect(
      await screen.findByText(/^Couldn't upload these results\./),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Open the sync queue" }),
    );
    expect(mockRouter.navigate).toHaveBeenCalledWith("/sync");
  });

  it("K6 shows not found, no results and an error", async () => {
    await open("unknown-session");
    expect(
      await screen.findByText("These results aren't on this phone"),
    ).toBeTruthy();
    finish();
    await open(running, "default", "noResults");
    expect(
      await screen.findByText("No test results in this session"),
    ).toBeTruthy();
    finish();
    await open(running, "error");
    expect(await screen.findByText("Couldn't open these results")).toBeTruthy();
  });
});
// Tests for K6 Test result: results with units and radio, a stopped test, saving offline, syncing, a rerun, a refused upload, not found.
