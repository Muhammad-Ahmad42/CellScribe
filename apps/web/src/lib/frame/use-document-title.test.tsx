import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useDocumentTitle } from "./use-document-title";

function Page({ title }: { title: string | null }) {
  useDocumentTitle(title);
  return null;
}

describe("useDocumentTitle", () => {
  afterEach(() => {
    document.title = "";
  });

  it("leaves the route's title until the data names the page", () => {
    document.title = "Route";
    render(<Page title={null} />);
    expect(document.title).toBe("Route");
  });

  it("holds the page's title over one written in afterwards", async () => {
    render(<Page title="Analysis results · 17 Nov · CellScribe" />);
    document.title = "Analysis results · CellScribe";
    await waitFor(() =>
      expect(document.title).toBe("Analysis results · 17 Nov · CellScribe"),
    );
  });

  it("follows a new title and lets go when the page leaves", async () => {
    const { rerender, unmount } = render(<Page title="One" />);
    rerender(<Page title="Two" />);
    expect(document.title).toBe("Two");
    unmount();
    document.title = "Next page";
    await new Promise((done) => setTimeout(done, 20));
    expect(document.title).toBe("Next page");
  });
});
// Tests useDocumentTitle: the route's title kept until data arrives, the page's title held over later writes, released on leaving.
