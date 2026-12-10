import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActionButton } from "./action-button";
import { HideWithheld } from "./hide-withheld";

function Row({ when }: { when: boolean }) {
  return (
    <HideWithheld when={when}>
      <ActionButton allowed={false}>Retire</ActionButton>
      <ActionButton allowed>Open</ActionButton>
    </HideWithheld>
  );
}

describe("HideWithheld (rows under a View only line)", () => {
  it("leaves out a button the role may not use and keeps one it may", () => {
    render(<Row when />);
    expect(screen.queryByRole("button", { name: "Retire" })).toBeNull();
    expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument();
  });

  it("keeps the withheld button, greyed, when the screen is not view only", () => {
    render(<Row when={false} />);
    expect(screen.getByRole("button", { name: "Retire" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
// Unit tests of the view-only switch: withheld buttons are left out only inside it, allowed ones always stay.
