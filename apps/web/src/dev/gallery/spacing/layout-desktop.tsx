import { LayoutFrame } from "./layout-frame";
import { LayoutTiles } from "./layout-tiles";

const PANEL = "absolute rounded-sm border border-border bg-surface-1";

export function LayoutDesktop() {
  return (
    <LayoutFrame>
      <div className="absolute inset-y-0 start-0 flex w-(--doc-spacing-rail-wide) flex-col gap-(--doc-spacing-rail-gap) border-e border-border bg-surface-1 px-2 py-(--doc-spacing-rail-pad-block)">
        <span className="h-(--doc-spacing-mark-height) w-(--doc-spacing-mark-wide) rounded-(--radius-kbd) bg-(--doc-spacing-ink) opacity-(--doc-spacing-mark-opacity)" />
        <span className="mt-(--doc-spacing-item-gap) h-(--doc-spacing-item-height) rounded-full bg-(--doc-spacing-moss)" />
        {Array.from({ length: 4 }, (_, index) => (
          <span
            key={index}
            className="h-(--doc-spacing-item-height) rounded-full bg-surface-3"
          />
        ))}
      </div>
      <div className="absolute start-(--doc-spacing-rail-wide) end-0 top-0 h-(--doc-spacing-topbar-height) border-b border-border" />
      <LayoutTiles
        count={3}
        className="start-(--doc-spacing-content-wide) w-(--doc-spacing-main-width)"
      />
      <div
        className={`${PANEL} start-(--doc-spacing-content-wide) top-(--doc-spacing-body-top) bottom-3 w-(--doc-spacing-main-width)`}
      />
      <div
        className={`${PANEL} end-3 top-(--doc-spacing-row-top) bottom-3 w-(--doc-spacing-detail-width) shadow-(--shadow-card)`}
      />
    </LayoutFrame>
  );
}
// The Desktop layout sketch: the full rail, the content and the detail panel side by side.
