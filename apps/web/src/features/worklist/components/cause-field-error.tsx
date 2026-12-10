import { Icon } from "@/components/ui/icon";
import { circleAlertGlyph } from "@/components/ui/icons";

type CauseFieldErrorProps = { id: string; message: string };

export function CauseFieldError({ id, message }: CauseFieldErrorProps) {
  return (
    <span
      id={id}
      className="flex items-start gap-field-error text-meta text-critical"
    >
      <Icon glyph={circleAlertGlyph} />
      {message}
    </span>
  );
}
// A line under a field that refused its value (O8 §8), with the critical icon, tied to the field by its id.
