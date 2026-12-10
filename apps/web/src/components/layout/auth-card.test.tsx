import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthCard } from "./auth-card";

describe("AuthCard (A1, P57)", () => {
  it("is a region named by its title, with the large logo above it", () => {
    const { container } = render(
      <AuthCard
        title="Sign in to CellScribe"
        description="Telecom KPI analysis and reporting"
      >
        <form aria-label="Sign in form" />
      </AuthCard>,
    );
    const card = screen.getByRole("region", { name: "Sign in to CellScribe" });
    expect(card.tagName).toBe("SECTION");
    expect(card.className).toContain("max-w-sign-in-card");
    expect(card.className).toContain("rounded-sign-in-card");
    expect(card.className).toContain("p-8");
    expect(card.className).not.toMatch(/(^|\s)p-4(\s|$)/);
    expect(screen.getByRole("heading", { level: 1 }).className).toContain(
      "text-page-title",
    );
    expect(
      screen.getByText("Telecom KPI analysis and reporting"),
    ).toBeInTheDocument();
    expect(container.querySelector(".size-logo-lg")).not.toBeNull();
  });

  it("sets the banner between the head and the body", () => {
    render(
      <AuthCard
        title="Sign in to CellScribe"
        banner={<div role="alert">{"Wrong"}</div>}
      >
        <form aria-label="Sign in form" />
      </AuthCard>,
    );
    const alert = screen.getByRole("alert");
    const form = screen.getByRole("form", { name: "Sign in form" });
    expect(alert.compareDocumentPosition(form)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
// Unit tests of the sign-in card: its region and title, the sign-in form of Card, the logo and the banner slot.
