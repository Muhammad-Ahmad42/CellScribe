import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { describe, expect, it } from "vitest";

import { Breadcrumbs } from "./breadcrumbs";

const trail = [
  { label: "Analyses", href: "#analyses" },
  { label: "Daily load · 17 Nov", href: "#load" },
  { label: "NR_0412_2" },
];

function TestLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a data-router="yes" {...props} />;
}

describe("Breadcrumbs (D4, E6, F5)", () => {
  it("is a navigation named for the trail", () => {
    render(<Breadcrumbs label="Breadcrumb" items={trail} />);
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();
  });

  it("links every crumb but the last, which is the current page", () => {
    render(<Breadcrumbs label="Breadcrumb" items={trail} />);
    expect(screen.getAllByRole("link")).toHaveLength(2);
    const current = screen.getByText("NR_0412_2");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.className).toContain("font-medium");
  });

  it("hides the slashes from screen readers", () => {
    const { container } = render(
      <Breadcrumbs label="Breadcrumb" items={trail} />,
    );
    const slashes = container.querySelectorAll('[aria-hidden="true"]');
    expect(slashes).toHaveLength(2);
    expect(slashes[0]?.textContent).toBe("/");
  });

  it("starts with a slash when it follows the workspace button", () => {
    const { container } = render(
      <Breadcrumbs
        label="Breadcrumb"
        items={[{ label: "Approvals" }]}
        leading
      />,
    );
    const slashes = container.querySelectorAll('[aria-hidden="true"]');
    expect(slashes).toHaveLength(1);
    expect(container.querySelector("nav")?.firstElementChild).toBe(slashes[0]);
  });

  it("renders its links through the link component it is given", () => {
    render(<Breadcrumbs label="Breadcrumb" items={trail} link={TestLink} />);
    expect(screen.getByRole("link", { name: "Analyses" })).toHaveAttribute(
      "data-router",
      "yes",
    );
  });
});
// Unit tests of the breadcrumbs: the landmark, the current crumb, the hidden and leading slashes, and the passed link.
