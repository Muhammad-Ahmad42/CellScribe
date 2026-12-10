import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthShell } from "./auth-shell";

vi.mock("@/components/media/ambient-background", () => ({
  AmbientBackground: ({
    video,
    image = true,
  }: {
    video?: readonly unknown[];
    image?: boolean;
  }) => (
    <div
      data-testid="ground"
      data-video={video ? video.length : 0}
      data-image={String(image)}
    />
  ),
}));

describe("AuthShell (A1, P57)", () => {
  it("lays the ground under a centred main and the footer row", () => {
    render(
      <AuthShell footer={<span>{"Privacy"}</span>}>
        <section aria-label="Sign in" />
      </AuthShell>,
    );
    const main = screen.getByRole("main");
    expect(main).toContainElement(
      screen.getByRole("region", { name: "Sign in" }),
    );
    expect(main.className).toContain("justify-center");
    expect(main.className).toContain("tablet:px-sign-in-inline");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Privacy");
    expect(screen.getByTestId("ground")).toBeInTheDocument();
  });

  it("passes the loop to the ground and leaves out an empty footer", () => {
    render(
      <AuthShell video={[{ src: "/ambient.webm", type: "video/webm" }]}>
        <p>{"Card"}</p>
      </AuthShell>,
    );
    expect(screen.getByTestId("ground")).toHaveAttribute("data-video", "1");
    expect(screen.queryByRole("contentinfo")).toBeNull();
  });

  it("draws no second ground where the root layout draws one", () => {
    const { rerender } = render(
      <AuthShell ground={false}>
        <p>{"Card"}</p>
      </AuthShell>,
    );
    expect(screen.queryByTestId("ground")).toBeNull();
    rerender(
      <AuthShell
        ground={false}
        video={[{ src: "/ambient.webm", type: "video/webm" }]}
      >
        <p>{"Card"}</p>
      </AuthShell>,
    );
    expect(screen.getByTestId("ground")).toHaveAttribute("data-image", "false");
  });
});
// Unit tests of the sign-in frame: its ground or none under the root's, the centred main and the footer slot.
