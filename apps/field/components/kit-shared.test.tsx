import { act, fireEvent, screen } from "@testing-library/react-native";

import { renderWithCopy } from "@/test/render";

import { Banner } from "./banner";
import { SegmentedControl } from "./segmented-control";
import { Switch } from "./switch";
import { SyncStatus } from "./sync-status";
import { Toast } from "./toast";

describe("phone kit, shared pieces", () => {
  it("Toast is announced, hides itself after its stay, and can be dismissed", async () => {
    jest.useFakeTimers();
    const onHide = jest.fn();
    await renderWithCopy(
      <Toast
        message="Sent · Site 0614"
        dismissLabel="Dismiss"
        onHide={onHide}
        lifetime={4000}
      />,
    );
    expect(await screen.findByText("Sent · Site 0614")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Dismiss" }));
    expect(onHide).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(4000);
    });
    expect(onHide).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it("Switch and SegmentedControl raise their changes and say their state", async () => {
    const onSwitch = jest.fn();
    const onPick = jest.fn();
    await renderWithCopy(
      <>
        <Switch
          label="Upload on Wi-Fi only"
          help="Saves mobile data"
          value
          onChange={onSwitch}
        />
        <SegmentedControl
          label="Theme"
          value="daylight"
          onChange={onPick}
          options={[
            { value: "daylight", label: "Light" },
            { value: "midnight", label: "Dark" },
          ]}
        />
      </>,
    );
    await fireEvent(
      screen.getByLabelText("Upload on Wi-Fi only"),
      "valueChange",
      false,
    );
    await fireEvent.press(screen.getByRole("radio", { name: "Dark" }));
    expect(onSwitch).toHaveBeenCalledWith(false);
    expect(onPick).toHaveBeenCalledWith("midnight");
    expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
  });

  it("SyncStatus opens the queue and Banner shows its lead", async () => {
    const onPress = jest.fn();
    await renderWithCopy(
      <>
        <SyncStatus
          state="failed"
          line="2 items couldn't upload"
          hint="Opens the sync queue"
          onPress={onPress}
        />
        <Banner tone="warning" lead="Syncing stopped.">
          Nothing uploads.
        </Banner>
      </>,
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "2 items couldn't upload" }),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Syncing stopped.", { exact: false })).toBeTruthy();
  });
});
// Tests for the kit pieces several screens share: Toast, Switch, SegmentedControl, SyncStatus and the Banner lead.
