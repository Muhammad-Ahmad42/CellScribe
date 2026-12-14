import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

type UploadCounterProps = { count: number; template: string };

export function UploadCounter({ count, template }: UploadCounterProps) {
  return (
    <Pill tone="primary" className="tabular-nums">
      {fillTemplate(template, { count })}
    </Pill>
  );
}
// The court's counter: how many files CellScribe has received in this visit.
