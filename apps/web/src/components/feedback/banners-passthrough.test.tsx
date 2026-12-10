import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StaleBanner } from "./stale-banner";
import { ViewOnlyBanner } from "./view-only-banner";

const extraClass = "extra-x";

describe("feedback banners pass props to their root", () => {
  it.each([
    ["StaleBanner", StaleBanner, "bg-warning-soft"],
    ["ViewOnlyBanner", ViewOnlyBanner, "bg-tint"],
  ])("%s", (_name, Part, tone) => {
    render(
      <Part
        lead="Lead"
        data-testid="root"
        data-demo="hover"
        className={extraClass}
      >
        Body
      </Part>,
    );
    const root = screen.getByTestId("root");
    expect(root).toHaveAttribute("data-demo", "hover");
    expect(root).toHaveClass(extraClass, "flex", tone);
  });
});
// Tests that the stale and view-only banners pass a caller's attributes and class to their root.
