import { fireEvent, screen } from "@testing-library/react-native";
import { CircleCheck, Inbox } from "lucide-react-native";
import { Text } from "react-native";

import { renderWithCopy, withCopy } from "@/test/render";

import { ActionBar } from "./action-bar";
import { Banner } from "./banner";
import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { ListRow } from "./list-row";
import { Pill } from "./pill";
import { Reading } from "./reading";
import { Sheet } from "./sheet";

describe("phone kit", () => {
  it("Button presses, shows its loading state, and explains why it is disabled", async () => {
    const onPress = jest.fn();
    await renderWithCopy(<Button label="Sign in" onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await screen.rerender(
      withCopy(
        <Button
          label="Sign in"
          onPress={onPress}
          disabled
          reason="Needs a connection"
        />,
      ),
    );
    expect(screen.getByText("Needs a connection")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled();
    await screen.rerender(
      withCopy(<Button label="Sign in" onPress={onPress} loading />),
    );
    expect(screen.getByRole("button", { name: "Sign in" })).toBeBusy();
  });

  it("Pill, Banner and Reading carry words, not colour alone", async () => {
    await renderWithCopy(
      <>
        <Pill label="Done" tone="success" icon={CircleCheck} />
        <Banner
          tone="warning"
          action={{ label: "Try again", onPress: jest.fn() }}
        >
          <Text>{"You're offline."}</Text>
        </Banner>
        <Reading
          label="RSRP"
          value={null}
          unit="dBm"
          missingLabel="No reading"
        />
      </>,
    );
    expect(screen.getByLabelText("Done")).toBeTruthy();
    expect(screen.getByText("You're offline.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.getByLabelText("RSRP, No reading")).toBeTruthy();
  });

  it("ListRow, EmptyState and ActionBar raise their events", async () => {
    const open = jest.fn();
    const check = jest.fn();
    const primary = jest.fn();
    await renderWithCopy(
      <>
        <ListRow
          title="Site 0412"
          meta="Open issue on NR_0412_2"
          onPress={open}
        />
        <EmptyState
          icon={Inbox}
          title="No visits today"
          action={{ label: "Check for visits", onPress: check }}
        />
        <ActionBar
          primary={{ label: "Open next visit", onPress: primary }}
          hint="Times in Asia/Riyadh"
        />
      </>,
    );
    await fireEvent.press(
      screen.getByRole("button", {
        name: "Site 0412, Open issue on NR_0412_2",
      }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Check for visits" }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Open next visit" }),
    );
    expect([open, check, primary].map((fn) => fn.mock.calls.length)).toEqual([
      1, 1, 1,
    ]);
    expect(screen.getByText("Times in Asia/Riyadh")).toBeTruthy();
  });

  it("Sheet shows its title and closes from the scrim", async () => {
    const close = jest.fn();
    await renderWithCopy(
      <Sheet open title="Finish the visit?" closeLabel="Close" onClose={close}>
        <Text>Body</Text>
      </Sheet>,
    );
    expect(
      screen.getByRole("header", { name: "Finish the visit?" }),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Close" }));
    expect(close).toHaveBeenCalled();
  });
});
// Tests for the phone kit: Button, Pill, Banner, Reading, ListRow, EmptyState, ActionBar and Sheet.
