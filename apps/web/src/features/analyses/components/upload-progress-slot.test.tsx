import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { hasUploads, markUploads } from "../store/uploads-presence";
import { UploadProgressSlot } from "./upload-progress-slot";

vi.mock("./upload-progress-host", () => ({
  UploadProgressHost: () => <p>O11 host</p>,
}));

const WS = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";
const words = {} as Parameters<typeof UploadProgressSlot>[0]["words"];

describe("O11's slot in the layout (B77)", () => {
  it("loads nothing until the tab makes an uploads store, then the host", async () => {
    render(<UploadProgressSlot workspaceId={WS} words={words} />);
    expect(hasUploads(WS)).toBe(false);
    expect(screen.queryByText("O11 host")).toBeNull();
    act(() => markUploads(WS));
    expect(await screen.findByText("O11 host")).toBeInTheDocument();
  });
});
// Tests that O11's host is loaded only once the workspace has an uploads store in this tab, so other pages carry none of it.
