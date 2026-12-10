import { mergeClasses } from "@/lib/styling/variants";

type SketchBlocksProps = {
  count: number;
  bar?: boolean;
  phone?: boolean;
};

export function SketchBlocks({ count, bar, phone }: SketchBlocksProps) {
  return (
    <div
      aria-hidden="true"
      className={mergeClasses(
        "flex flex-1 flex-col gap-2 p-(--doc-navigation-sketch-pad)",
        phone && "p-(--doc-navigation-sketch-pad-phone)",
      )}
    >
      {bar ? (
        <span className="h-(--doc-navigation-sketch-bar) w-(--doc-navigation-sketch-bar-width) rounded-sm bg-surface-3" />
      ) : null}
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={mergeClasses(
            "h-(--doc-navigation-sketch-block) rounded-(--doc-navigation-sketch-radius) border border-border bg-surface-1",
            phone && "h-(--doc-navigation-sketch-block-phone)",
          )}
        />
      ))}
    </div>
  );
}
// The placeholder content of the Navigation board's smaller stages: a title bar and stacked blocks.
