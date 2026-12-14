import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithCopy } from "@/test/render";

import { RadioView } from "../components/radio-view";
import { samplingFor } from "../lib/sampling-policy";
import { finish, prepare, site0412 } from "./prepare";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

async function open(...args: Parameters<typeof prepare>) {
  prepare(...args);
  await renderWithCopy(<RadioView visitId={site0412} />);
}

afterEach(finish);

describe("K4 Radio view", () => {
  it("K4 shows the serving cell's readings with units", async () => {
    await open();
    expect(await screen.findByText("NR_0412_2")).toBeTruthy();
    expect(screen.getByText("Serving: NR_0412_2 · SA")).toBeTruthy();
    expect(screen.getByLabelText("Recording")).toBeTruthy();
    expect(screen.getByText("PCI 226 · n78 · NR")).toBeTruthy();
    expect(screen.getAllByText("dBm").length).toBeGreaterThan(0);
    expect(screen.getByText("Neighbour cells · 3")).toBeTruthy();
    expect(screen.getByText("NR_0412_1")).toBeTruthy();
    expect(screen.getByText("Times in Asia/Riyadh")).toBeTruthy();
    expect(screen.getByText("Open issue · PSCell change success")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mark a point" })).toBeTruthy();
  });

  it("K4 explains a phone that reports only the LTE anchor", async () => {
    await open("default", "nsaAnchorOnly");
    expect(await screen.findByText("Serving: PCI 112 · B3 · NSA")).toBeTruthy();
    expect(
      screen.getByText(/This phone doesn't report the 5G leg/),
    ).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "More readings" }),
    );
    expect(screen.getAllByText("Not reported by this phone").length).toBe(3);
  });

  it("K4 explains an empty neighbour list", async () => {
    await open("default", "noNeighbours");
    expect(await screen.findByText("Neighbour cells · 0")).toBeTruthy();
    expect(screen.getByText(/No neighbour cells reported/)).toBeTruthy();
  });

  it("K4 keeps recording with no signal", async () => {
    await open("default", "noSignal");
    expect(await screen.findByText("No serving cell")).toBeTruthy();
    expect(screen.getByLabelText("No signal")).toBeTruthy();
    expect(screen.getByText("Serving: none")).toBeTruthy();
  });

  it("K4 pauses and resumes recording", async () => {
    await open();
    await fireEvent.press(await screen.findByRole("button", { name: "Pause" }));
    expect(
      await screen.findByText(/Readings still show here but aren't saved/),
    ).toBeTruthy();
    expect(screen.getByLabelText("Paused")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Resume" }));
    expect(await screen.findByLabelText("Recording")).toBeTruthy();
  });

  it("K4 marks a point offline", async () => {
    await open("offline");
    expect(
      await screen.findByText(
        "Offline. Everything is saved on this phone and syncs later.",
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Mark a point" }));
    expect(
      (await screen.findAllByText(/^Marked point 3 · /)).length,
    ).toBeGreaterThan(0);
  });

  it("K4 asks for precise location when the first session starts", async () => {
    await open("default", "firstAsk");
    expect(await screen.findByLabelText("Not recording")).toBeTruthy();
    await fireEvent.press(
      screen.getByRole("button", { name: "Start session" }),
    );
    expect(
      await screen.findByRole("header", { name: "Allow precise location" }),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByRole("header", { name: "Allow phone state" }),
    ).toBeTruthy();
    await fireEvent.press(screen.getAllByRole("button", { name: "Skip" })[1]!);
    expect(await screen.findByLabelText("Recording")).toBeTruthy();
    expect(
      screen.getByText(
        /Without phone state, this phone doesn't report the 5G mode\./,
      ),
    ).toBeTruthy();
  });

  it("K4 explains refused location and the Android-only state on iOS", async () => {
    await open("default", "locationRefused");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Start session" }),
    );
    expect(
      await screen.findByText("Sessions need precise location"),
    ).toBeTruthy();
    finish();
    await open("default", "ios");
    expect(
      await screen.findByText("Radio readings need an Android phone"),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Run tests" }));
    expect(mockRouter.push).toHaveBeenCalledWith(`/visits/${site0412}/tests`);
  });

  it("K4 shows view only and a radio failure", async () => {
    await open("noPermission");
    expect(
      await screen.findByText(/^View only\. Field engineers record sessions\./),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mark a point" })).toBeDisabled();
    finish();
    await open("error");
    expect(await screen.findByText("Couldn't read the radio")).toBeTruthy();
  });

  it("K4 slows sampling when still or on low battery", async () => {
    expect(
      samplingFor({ battery_pct: 82, battery_saver: false, moving: true }),
    ).toEqual({ interval_s: 1, reason: "moving" });
    expect(
      samplingFor({ battery_pct: 82, battery_saver: false, moving: false }),
    ).toEqual({ interval_s: 5, reason: "still" });
    expect(
      samplingFor({ battery_pct: 18, battery_saver: false, moving: false }),
    ).toEqual({ interval_s: 15, reason: "battery" });
    await open("default", "lowBattery");
    expect(await screen.findByText("Every 5 s · battery low")).toBeTruthy();
  });
});
// Tests for K4 Radio view: readings, the LTE anchor, no neighbours, no signal, pause, marking, permissions, iOS, view only and sampling.
