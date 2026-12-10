import type { ReactNode } from "react";

type AuditEventSectionProps = {
  title: string;
  children: ReactNode;
  after?: ReactNode;
};

export function AuditEventSection(props: AuditEventSectionProps) {
  const { title, children, after } = props;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-card-heading">{title}</h3>
      <dl className="m-0 flex flex-col gap-2 text-secondary">{children}</dl>
      {after}
    </section>
  );
}
// One titled part of the event drawer (J14 §4.3), such as "Details", "Versions" or "Chain": a list of values and any line after it.
