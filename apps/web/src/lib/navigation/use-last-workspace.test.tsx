import { renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { SOUTH } from "./mocks/nav-test-kit";
import { LAST_WORKSPACE_COOKIE, lastWorkspaceCookie } from "./start";
import { useLastWorkspace } from "./use-last-workspace";

function Shown() {
  return <span>{useLastWorkspace() ?? "none"}</span>;
}

afterEach(() => {
  document.cookie = `${LAST_WORKSPACE_COOKIE}=; Path=/; Max-Age=0`;
});

describe("useLastWorkspace (06 §3.3)", () => {
  it("reads the workspace the cookie names", () => {
    document.cookie = lastWorkspaceCookie(SOUTH.id);
    const { result } = renderHook(() => useLastWorkspace());
    expect(result.current).toBe(SOUTH.id);
  });

  it("gives nothing without the cookie", () => {
    const { result } = renderHook(() => useLastWorkspace());
    expect(result.current).toBeNull();
  });

  it("gives nothing on the server, so hydration matches", () => {
    document.cookie = lastWorkspaceCookie(SOUTH.id);
    expect(renderToString(<Shown />)).toBe("<span>none</span>");
  });
});
// Tests the last-workspace hook: the cookie's workspace, nothing without it, and nothing in a server render.
