import { LayoutFrame } from "./layout-frame";

export function LayoutPhone() {
  return (
    <LayoutFrame className="w-(--doc-spacing-phone-width) rounded-(--doc-spacing-phone-radius)">
      <div className="absolute inset-x-0 top-0 h-(--doc-spacing-phone-bar) border-b border-border" />
      <div className="absolute inset-x-2 top-(--doc-spacing-phone-list-top) flex flex-col gap-(--doc-spacing-item-gap)">
        {Array.from({ length: 4 }, (_, index) => (
          <span
            key={index}
            className="h-(--doc-spacing-phone-card) rounded-(--radius-control-sm) border border-border bg-surface-1"
          />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-(--doc-spacing-phone-tabs) items-center justify-around border-t border-border bg-surface-1">
        <span className="h-2 w-(--doc-spacing-current-width) rounded-full bg-primary-soft-strong shadow-(--doc-spacing-current-ring)" />
        {Array.from({ length: 3 }, (_, index) => (
          <span key={index} className="size-2 rounded-full bg-surface-3" />
        ))}
      </div>
    </LayoutFrame>
  );
}
// The Phone layout sketch: stacked cards above a bottom bar.
