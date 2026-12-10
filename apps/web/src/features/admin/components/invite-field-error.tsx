import { Icon } from "@/components/ui/icon";
import { circleAlertGlyph } from "@/components/ui/icons";

type InviteFieldErrorProps = { id: string; message: string };

export function InviteFieldError({ id, message }: InviteFieldErrorProps) {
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
// A field's error line outside the Field (the board's icon and message in critical), for the workspaces' group.
