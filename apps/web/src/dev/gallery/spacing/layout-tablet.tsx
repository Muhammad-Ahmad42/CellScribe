import { LayoutFrame } from "./layout-frame";
import { LayoutTiles } from "./layout-tiles";

export function LayoutTablet() {
  return (
    <LayoutFrame>
      <div className="absolute inset-x-0 top-0 flex h-(--doc-spacing-topbar-height) items-center gap-(--doc-spacing-item-gap) border-b border-border px-(--doc-spacing-menu-pad)">
        <span className="h-(--doc-spacing-menu-line) w-3 rounded-(--radius-legend-line) bg-(--doc-spacing-ink) shadow-(--doc-spacing-menu-shadow)" />
      </div>
      <LayoutTiles count={2} className="inset-x-3" />
      <div className="absolute inset-x-3 top-(--doc-spacing-body-top) bottom-3 rounded-sm border border-border bg-surface-1" />
      <div className="absolute inset-0 bg-scrim" />
      <div className="absolute inset-y-0 start-0 flex w-(--doc-spacing-drawer-width) flex-col gap-2 rounded-e-(--radius-logo-lg) glass px-3 py-4">
        <span className="h-(--doc-spacing-mark-height) w-(--doc-spacing-mark-drawer) rounded-(--radius-kbd) bg-(--doc-spacing-ink) opacity-(--doc-spacing-mark-opacity)" />
        <span className="mt-(--doc-spacing-item-gap) h-3 rounded-full bg-(--doc-spacing-moss)" />
        {Array.from({ length: 3 }, (_, index) => (
          <span
            key={index}
            className="h-3 rounded-full bg-(--doc-spacing-drawer-item)"
          />
        ))}
      </div>
    </LayoutFrame>
  );
}
// The Tablet layout sketch: a top bar with a menu mark, and the rail as a glass sheet over a scrim.
