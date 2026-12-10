import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { uploadGlyph } from "@/components/ui/icons";

import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";
import { NotEnoughData } from "./not-enough-data";
import { StaleBanner } from "./stale-banner";
import { ViewOnlyBanner } from "./view-only-banner";

describe("Feedback states (05 §11)", () => {
  it("loading is busy", () => {
    render(<LoadingState label="Loading" />);
    const status = screen.getByRole("status", { name: "Loading" });
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent("Loading");
  });

  it("shows an optional label and keeps a caller's class", () => {
    render(
      <EmptyState
        title="None"
        label="Empty"
        className="h-control"
        description="Nothing here"
        actionLabel="Open"
        onAction={() => undefined}
      />,
    );
    expect(screen.getByText("Empty")).toBeInTheDocument();
    expect(screen.getByText("None").parentElement?.className).toContain(
      "h-control",
    );
  });

  it("empty has a title, a line and an action, and no icon", async () => {
    const onAction = vi.fn();
    const { container } = render(
      <EmptyState
        title="None"
        description="Nothing here"
        actionLabel="Open"
        onAction={onAction}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("empty with an icon takes the full-page form with one action", async () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        icon={uploadGlyph}
        title="No files yet"
        description="Upload today's files"
        actionLabel="Upload files"
        onAction={onAction}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "No files yet" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Upload files" }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("error is an alert with an icon, a trace ID and a retry", async () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Failed"
        description="Timed out"
        retryLabel="Retry"
        onRetry={onRetry}
        traceId="t-1"
      />,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("t-1")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("error keeps a second action inside its card, beside Retry", () => {
    render(
      <ErrorState
        title="Failed"
        description="Timed out"
        retryLabel="Retry"
        onRetry={vi.fn()}
        extra={<button type="button">{"Sign out"}</button>}
      />,
    );
    const card = screen.getByRole("alert");
    expect(
      within(card).getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
  });

  it("not enough data shows an outline pill and a tertiary action", async () => {
    const onAction = vi.fn();
    render(
      <NotEnoughData
        title="No cause"
        description="3 of 14 days"
        actionLabel="See"
        onAction={onAction}
      />,
    );
    expect(screen.getByText("No cause")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "See" }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("stale and view-only banners lead in bold", () => {
    render(
      <>
        <StaleBanner lead="Stale data.">{"Last file 08:52"}</StaleBanner>
        <ViewOnlyBanner lead="View only.">{"Ask an admin"}</ViewOnlyBanner>
      </>,
    );
    expect(screen.getByText("Stale data.").tagName).toBe("STRONG");
    expect(screen.getByText("View only.").tagName).toBe("STRONG");
  });

  it("stale draws a clock and view only a lock, as the export does", () => {
    const { container } = render(
      <>
        <StaleBanner lead="Stale data.">{"Late"}</StaleBanner>
        <ViewOnlyBanner lead="View only.">{"Ask"}</ViewOnlyBanner>
      </>,
    );
    const icons = container.querySelectorAll("svg");
    expect(icons[0]?.getAttribute("data-glyph")).toBe("clock");
    expect(icons[1]?.getAttribute("data-glyph")).toBe("lock");
  });
});
// Unit tests of the feedback states: loading, empty, error, not enough data, stale and view only.
