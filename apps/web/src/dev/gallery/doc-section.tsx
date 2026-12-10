import type { ReactNode } from "react";

type DocSectionProps = {
  title: ReactNode;
  className?: string;
  children: ReactNode;
};

export function DocSection({ title, className, children }: DocSectionProps) {
  return (
    <section className={`flex min-w-0 flex-col gap-4 ${className ?? ""}`}>
      <h2 className="text-section-heading">{title}</h2>
      {children}
    </section>
  );
}
// A board section (doc-section, doc-h2): its heading, then its content, 16 apart.
