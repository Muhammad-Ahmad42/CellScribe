import { act, render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CountView } from "@/lib/counts";

import { FrameCountsProvider, sameCount, useFrameCount } from "./frame-counts";
import { useFeedFrameCount } from "./use-feed-frame-count";

const route = vi.hoisted(() => ({ pathname: "/w/a/home" }));

vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

function Feeder(props: { view: CountView; retry: () => void }) {
  useFeedFrameCount("approvals", props.view, props.retry);
  return null;
}

function Reader({ seen }: { seen: (view: CountView) => void }) {
  seen(useFrameCount("approvals"));
  return null;
}

function frame(view: CountView, retry = vi.fn()) {
  const seen = vi.fn<(view: CountView) => void>();
  const tree = (current: CountView) => (
    <FrameCountsProvider>
      <Feeder view={current} retry={retry} />
      <Reader seen={seen} />
    </FrameCountsProvider>
  );
  const result = render(tree(view));
  return {
    seen,
    retry,
    again: (next: CountView) => result.rerender(tree(next)),
  };
}

const last = (seen: ReturnType<typeof vi.fn>) => seen.mock.calls.at(-1)?.[0];

beforeEach(() => {
  route.pathname = "/w/a/home";
});

describe("lib/frame counts (C1 §6, §8)", () => {
  it("reads pending outside a provider and before a feature reports", () => {
    const { result } = renderHook(() => useFrameCount("unread"));
    expect(result.current).toEqual({ kind: "pending" });
  });

  it("passes a feature's count to the frame's readers", () => {
    const { seen, again } = frame({ kind: "some", count: 3 });
    expect(last(seen)).toEqual({ kind: "some", count: 3 });
    again({ kind: "none" });
    expect(last(seen)).toEqual({ kind: "none" });
  });

  it("fetches a failed count again when the page changes, and only then", () => {
    const { retry, again } = frame({ kind: "error" });
    expect(retry).not.toHaveBeenCalled();
    route.pathname = "/w/a/approvals";
    again({ kind: "error" });
    expect(retry).toHaveBeenCalledOnce();
    route.pathname = "/w/a/reports";
    act(() => again({ kind: "some", count: 1 }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("compares counts by kind and number", () => {
    expect(
      sameCount({ kind: "some", count: 2 }, { kind: "some", count: 2 }),
    ).toBe(true);
    expect(
      sameCount({ kind: "some", count: 2 }, { kind: "some", count: 3 }),
    ).toBe(false);
    expect(sameCount({ kind: "none" }, { kind: "error" })).toBe(false);
  });
});

describe("lib/frame counts without a page", () => {
  it("keeps its readers pending once the feature leaves", () => {
    const seen = vi.fn<(view: CountView) => void>();
    const Tree = ({ children }: { children?: ReactNode }) => (
      <FrameCountsProvider>
        {children}
        <Reader seen={seen} />
      </FrameCountsProvider>
    );
    const { rerender } = render(
      <Tree>
        <Feeder view={{ kind: "some", count: 4 }} retry={vi.fn()} />
      </Tree>,
    );
    expect(last(seen)).toEqual({ kind: "some", count: 4 });
    rerender(<Tree />);
    expect(last(seen)).toEqual({ kind: "pending" });
  });
});
// Unit tests of the frame counts: pending by default, a feature's count passed on, the retry on a page change, and unmounting.
