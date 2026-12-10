import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EvidenceRow } from "./evidence-row";

describe("EvidenceRow", () => {
  it("names its stance with a word and shows the sources", () => {
    render(
      <EvidenceRow
        stance="for"
        stanceLabel="Supports"
        text="Drops began at 06:10"
        sources={<button type="button">{"alarms.csv"}</button>}
      />,
    );
    expect(screen.getByRole("img", { name: "Supports" })).toBeInTheDocument();
    expect(screen.getByText("Drops began at 06:10")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "alarms.csv" }),
    ).toBeInTheDocument();
  });

  it("marks an against row", () => {
    const { container } = render(
      <EvidenceRow stance="against" stanceLabel="Against" text="t" />,
    );
    expect(container.firstElementChild).toHaveAttribute(
      "data-stance",
      "against",
    );
  });
});
// Unit tests of the EvidenceRow: stance label, text and sources.
