import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError, clearReportedErrors, reportedErrors } from "@/lib/errors";

import { SectionBoundary } from "./section-boundary";

const flag = { broken: true, error: new Error("boom") as unknown };

function Child() {
  if (flag.broken) throw flag.error;
  return <p>All good</p>;
}

function frame() {
  return (
    <SectionBoundary
      title="Couldn't show this part"
      description="Something went wrong while showing it. Nothing was lost."
      retryLabel="Retry"
      referenceTemplate="Reference {traceId}"
    >
      <Child />
    </SectionBoundary>
  );
}

describe("SectionBoundary (06 §14)", () => {
  beforeEach(() => {
    flag.broken = true;
    flag.error = new Error("boom");
    clearReportedErrors();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows the error state when a child throws and reports it once", () => {
    render(frame());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't show this part",
    );
    expect(screen.getByText(/Nothing was lost/)).toBeInTheDocument();
    expect(reportedErrors()).toHaveLength(1);
  });

  it("names the reference when the error carries a trace ID", () => {
    flag.error = appError("defect", { traceId: "trace-9" });
    render(frame());
    expect(screen.getByText("Reference trace-9")).toBeInTheDocument();
  });

  it("recovers on Retry once the child renders", async () => {
    render(frame());
    flag.broken = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    expect(screen.getByText("All good")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(reportedErrors()).toHaveLength(1);
  });

  it("moves focus into the recovered part, not body", async () => {
    render(frame());
    flag.broken = false;
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    const part = screen.getByText("All good").parentElement;
    expect(part).toHaveFocus();
    expect(document.body).not.toHaveFocus();
  });

  it("does not report the same failure twice on a repeated Retry", async () => {
    render(frame());
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Retry" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(reportedErrors()).toHaveLength(1);
  });
});
// Tests for the SectionBoundary: the error state, the trace reference, Retry recovery and the single report.
