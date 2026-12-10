import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { PageNavigationProvider, usePageNavigated } from "./page-navigation";

const route = vi.hoisted(() => ({ pathname: "/w/a/home" }));

vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <PageNavigationProvider>{children}</PageNavigationProvider>
);

describe("C1 page navigation mark (C1 §11)", () => {
  it("is off for the first page and stays on after the first page change", () => {
    const { result, rerender } = renderHook(() => usePageNavigated(), {
      wrapper,
    });
    expect(result.current).toBe(false);
    route.pathname = "/w/a/approvals";
    rerender();
    expect(result.current).toBe(true);
    route.pathname = "/w/a/home";
    rerender();
    expect(result.current).toBe(true);
  });
});
// Unit test of the page navigation mark: the first page shows at once, every later page plays the transition.
