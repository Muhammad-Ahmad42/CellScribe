import { act, renderHook } from "@testing-library/react";
import type { KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { useSearchMenu, type SearchMenuOption } from "./use-search-menu";

const options: SearchMenuOption[] = [
  { value: "north", label: "North region" },
  { value: "south", label: "South region" },
];

const key = (name: string) =>
  ({
    key: name,
    preventDefault: vi.fn(),
  }) as unknown as KeyboardEvent<HTMLInputElement>;

describe("useSearchMenu (P95)", () => {
  it("matches names ignoring case and resets the highlight on each change", () => {
    const { result } = renderHook(() => useSearchMenu(options, vi.fn()));
    expect(result.current.active).toBe(-1);
    act(() => result.current.type("SOUTH"));
    expect(result.current.shown.map((o) => o.value)).toEqual(["south"]);
    expect(result.current.active).toBe(0);
    act(() => result.current.clear());
    expect(result.current.shown).toHaveLength(2);
    expect(result.current.active).toBe(-1);
  });

  it("wraps the arrows round the list, starting from either end", () => {
    const { result } = renderHook(() => useSearchMenu(options, vi.fn()));
    act(() => result.current.onKeyDown(key("ArrowUp")));
    expect(result.current.active).toBe(1);
    act(() => result.current.onKeyDown(key("ArrowDown")));
    expect(result.current.active).toBe(0);
  });

  it("takes a filter from its caller, such as an accent-folding one", () => {
    const filter = vi.fn(() => true);
    const { result } = renderHook(() =>
      useSearchMenu(options, vi.fn(), filter),
    );
    act(() => result.current.type("n"));
    expect(filter).toHaveBeenCalledWith(options[0], "n");
  });

  it("does nothing on Enter while no option is highlighted", () => {
    const onChoose = vi.fn();
    const { result } = renderHook(() => useSearchMenu(options, onChoose));
    const enter = key("Enter");
    act(() => result.current.onKeyDown(enter));
    expect(onChoose).not.toHaveBeenCalled();
    expect(enter.preventDefault).not.toHaveBeenCalled();
  });
});
// Unit tests of the SearchMenu's state: matching, the highlight, wrapping arrows, a caller's filter and Enter.
