export function matchesState(
  element: Element | null | undefined,
  state: ":hover" | ":focus-visible",
): boolean {
  try {
    return element?.matches(state) ?? false;
  } catch {
    return false;
  }
}
// Whether an element is in a pointer or focus state; not, where the browser does not know the state.
