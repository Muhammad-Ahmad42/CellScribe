import { useId, type HTMLAttributes, type ReactNode } from "react";

import { circleAlertGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { Icon } from "./icon";

type ControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type FieldProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  label: string;
  help?: string;
  error?: string;
  labelEnd?: ReactNode;
  children: (control: ControlProps) => ReactNode;
};

export function Field({
  label,
  help,
  error,
  labelEnd,
  className,
  children,
  ...rest
}: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const control: ControlProps = {
    id,
    "aria-describedby": help || error ? messageId : undefined,
    "aria-invalid": error ? true : undefined,
  };
  const labelled = (
    <label htmlFor={id} className="text-label tracking-label text-text">
      {label}
    </label>
  );
  return (
    <div
      className={mergeClasses("flex min-w-0 flex-col gap-field", className)}
      {...rest}
    >
      {labelEnd ? (
        <div className="flex items-baseline justify-between">
          {labelled}
          {labelEnd}
        </div>
      ) : (
        labelled
      )}
      {children(control)}
      {error ? (
        <span
          id={messageId}
          className="flex items-start gap-field-error text-meta text-critical"
        >
          <Icon glyph={circleAlertGlyph} />
          {error}
        </span>
      ) : help ? (
        <span id={messageId} className="text-meta text-text-muted">
          {help}
        </span>
      ) : null}
    </div>
  );
}
// The Field (cs-field): a label above a control, with an optional action at its end (A1), help or an error below, wired by id.
