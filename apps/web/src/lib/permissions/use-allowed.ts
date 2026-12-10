export function useAllowed<Action extends string>(
  allowedActions: readonly Action[] | null | undefined,
  action: Action,
): boolean {
  return allowedActions?.includes(action) ?? false;
}
// Whether an item's allowed_actions hold an action (06 §8, F3): the API decides per item; a missing list allows nothing.
