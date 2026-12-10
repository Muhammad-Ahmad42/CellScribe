export function WorkspaceMark({ name }: { name: string }) {
  const initial = Array.from(name.trim())[0] ?? "";
  return (
    <span
      aria-hidden="true"
      className="inline-grid size-ws-mark shrink-0 place-items-center rounded-full bg-tint text-badge text-primary-text"
    >
      {initial.toLocaleUpperCase()}
    </span>
  );
}
// The workspace mark of B4's rows (B4 §4): the first letter of the name in a round tint, as the workspace button draws it.
