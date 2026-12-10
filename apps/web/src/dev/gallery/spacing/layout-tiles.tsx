type LayoutTilesProps = { count: 2 | 3; className: string };

export function LayoutTiles({ count, className }: LayoutTilesProps) {
  return (
    <div
      className={`absolute top-(--doc-spacing-row-top) grid gap-(--doc-spacing-tile-gap) ${count === 3 ? "grid-cols-3" : "grid-cols-2"} ${className}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="h-(--doc-spacing-tile-height) rounded-sm border border-border bg-surface-1"
        />
      ))}
    </div>
  );
}
// A row of small tiles drawn in a layout sketch.
