import type { ReactNode } from "react";

type AuditDlRowProps = { label: string; children: ReactNode };

export function AuditDlRow({ label, children }: AuditDlRowProps) {
  return (
    <div className="flex flex-col">
      <dt className="text-label text-text-muted">{label}</dt>
      <dd className="m-0 min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}
// One label and value of the event drawer's lists (J14 §4.3): the label in Mist over its plain-text value.
