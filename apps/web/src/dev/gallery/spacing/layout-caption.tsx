import { doc } from "../doc-styles";

type LayoutCaptionProps = { name: string; note: string };

export function LayoutCaption({ name, note }: LayoutCaptionProps) {
  return (
    <div className="flex flex-col gap-(--doc-spacing-caption-gap)">
      <span className={doc.h3}>{name}</span>
      <span className={doc.note}>{note}</span>
    </div>
  );
}
// The name and one-line note under a layout frame.
