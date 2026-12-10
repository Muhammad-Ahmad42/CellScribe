import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { clockGlyph } from "@/components/ui/icons";

import { Timeline } from "./timeline";
import { TimelineStep } from "./timeline-step";

describe("Timeline", () => {
  it("lists steps with a state word each and marks the current one", () => {
    render(
      <Timeline>
        <TimelineStep state="done" stateLabel="Done">
          {"Drafted"}
        </TimelineStep>
        <TimelineStep state="current" stateLabel="Now">
          {"Checking"}
        </TimelineStep>
        <TimelineStep stateLabel="To do">{"Sent"}</TimelineStep>
        <TimelineStep state="failed" stateLabel="Failed">
          {"Mail"}
        </TimelineStep>
      </Timeline>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByRole("img", { name: "Failed" })).toBeInTheDocument();
    expect(screen.getByText("Checking").closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.getByText("Drafted").closest("li")).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("shows a stopped step as a quiet dot with a word, and takes another icon", () => {
    render(
      <Timeline>
        <TimelineStep state="stopped" stateLabel="Stopped">
          {"Rejected by Sara"}
        </TimelineStep>
        <TimelineStep state="stopped" stateLabel="Expired" icon={clockGlyph}>
          {"Expired"}
        </TimelineStep>
      </Timeline>,
    );
    const stopped = screen.getByRole("img", { name: "Stopped" });
    expect(stopped.parentElement?.className).toContain("bg-surface-3");
    expect(stopped.parentElement?.className).toContain("text-text-muted");
    expect(screen.getByRole("img", { name: "Expired" })).toBeInTheDocument();
    expect(
      screen.getByText("Rejected by Sara").closest("li"),
    ).not.toHaveAttribute("aria-current");
  });
});
// Unit tests of the Timeline and its steps: states, labels and the current step.
