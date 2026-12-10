import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResponsiveImage } from "./responsive-image";

describe("ResponsiveImage (05 §12)", () => {
  it("serves through next/image with its alt text and sizes", () => {
    render(
      <ResponsiveImage
        src="/_next/static/media/x.jpg"
        alt="A tower at night"
        width={640}
        height={360}
        sizes="50vw"
      />,
    );
    const image = screen.getByRole("img", { name: "A tower at night" });
    expect(image.getAttribute("srcset")).toContain("/_next/image");
    expect(image).toHaveAttribute("sizes", "50vw");
  });

  it("uses a blur placeholder when a blur image is given", () => {
    render(
      <ResponsiveImage
        src="/_next/static/media/x.jpg"
        alt="Sky"
        width={640}
        height={360}
        blurDataURL="data:image/png;base64,AAAA"
      />,
    );
    expect(
      screen.getByRole("img", { name: "Sky" }).getAttribute("style"),
    ).toContain("background-image");
  });
});
// Unit tests of the responsive image: next/image output, alt text, sizes and the blur placeholder.
