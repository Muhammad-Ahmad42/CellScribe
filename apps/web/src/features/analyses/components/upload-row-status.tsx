import { Pill } from "@/components/ui/pill";
import { mergeClasses } from "@/lib/styling/variants";

import type { RowView } from "../lib/upload-view";

type UploadRowStatusProps = { view: RowView };

export function UploadRowStatus({ view }: UploadRowStatusProps) {
  const { pill, status, muted } = view;
  if (pill) {
    return (
      <Pill tone={pill.tone} icon={pill.icon}>
        {pill.label}
      </Pill>
    );
  }
  if (!status) return null;
  return (
    <span
      className={mergeClasses(
        "text-secondary tabular-nums",
        muted ? "text-text-muted" : "text-text",
      )}
    >
      {status}
    </span>
  );
}
// A row's state (E3 §8, O11 §8): its pill with an icon and a word, or its words, such as "Uploading · 64%" or "Checking columns".
