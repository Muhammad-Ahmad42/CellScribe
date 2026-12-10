import { LayoutFrame } from "./layout-frame";
import { LayoutTiles } from "./layout-tiles";

export function LayoutLaptop() {
  return (
    <LayoutFrame>
      <div className="absolute inset-y-0 start-0 flex w-(--doc-spacing-rail-narrow) flex-col items-center gap-2 border-e border-border bg-surface-1 pt-(--doc-spacing-rail-pad-block)">
        <span className="size-3 rounded-(--radius-kbd) bg-(--doc-spacing-ink) opacity-(--doc-spacing-mark-opacity)" />
        <span className="mt-1 size-(--doc-spacing-dot-large) rounded-full bg-(--doc-spacing-moss)" />
        {Array.from({ length: 3 }, (_, index) => (
          <span
            key={index}
            className="size-(--doc-spacing-item-height) rounded-full bg-surface-3"
          />
        ))}
      </div>
      <div className="absolute start-(--doc-spacing-rail-narrow) end-0 top-0 h-(--doc-spacing-topbar-height) border-b border-border" />
      <LayoutTiles
        count={3}
        className="start-(--doc-spacing-content-narrow) end-3"
      />
      <div className="absolute start-(--doc-spacing-content-narrow) end-3 top-(--doc-spacing-body-top) bottom-3 rounded-sm border border-border bg-surface-1" />
      <div className="absolute inset-y-0 end-0 w-(--doc-spacing-sheet-width) rounded-none glass border-0 border-s" />
    </LayoutFrame>
  );
}
// The Laptop layout sketch: the icon rail, the content, and the detail as a glass drawer.
