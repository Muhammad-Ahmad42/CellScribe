import { doc } from "../doc-styles";

type StageCaptionProps = { name: string; note: string };

export function StageCaption({ name, note }: StageCaptionProps) {
  return (
    <div className="flex flex-col gap-(--doc-navigation-caption-gap)">
      <span className={doc.h3}>{name}</span>
      <span className={doc.note}>{note}</span>
    </div>
  );
}
// The name and note under each of the Navigation board's smaller stages.
