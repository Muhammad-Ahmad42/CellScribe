type DemoDataBadgeProps = { label: string };

export function DemoDataBadge({ label }: DemoDataBadgeProps) {
  return (
    <aside
      aria-label={label}
      data-demo-badge=""
      className="pointer-events-none fixed end-3 bottom-bottombar z-(--z-demo-badge) m-0 inline-flex h-tag items-center rounded-sm bg-inverse px-tag-pad text-mark text-on-inverse select-none in-data-foot-sheet:top-3 in-data-foot-sheet:bottom-auto tablet:bottom-0"
    >
      {label}
    </aside>
  );
}
// The Demo data badge (06 §7, C1 §4.3): a named aside above every layer, at the foot's end, or the top end while a foot sheet is open.
