import { type ReactNode, useId } from "react";

type Labels = { labelId: string; helpId: string };

type ProfileSettingRowProps = {
  label: string;
  help: string;
  control: (labels: Labels) => ReactNode;
};

export function ProfileSettingRow({
  label,
  help,
  control,
}: ProfileSettingRowProps) {
  const labelId = useId();
  const helpId = useId();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex min-w-0 flex-1 flex-col gap-1 max-tablet:basis-full">
        <span id={labelId} className="text-label tracking-label text-text">
          {label}
        </span>
        <span id={helpId} className="text-meta text-text-muted">
          {help}
        </span>
      </div>
      {control({ labelId, helpId })}
    </div>
  );
}
// One row of J1's cards (J1 §4): its label and help at the start and its control at the end, wrapping under at narrow widths.
