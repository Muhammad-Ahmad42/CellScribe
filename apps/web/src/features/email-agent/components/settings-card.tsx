import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";

type SettingsCardProps = {
  title: string;
  line?: string;
  end?: ReactNode;
  busy?: boolean;
  children?: ReactNode;
};

export function SettingsCard(props: SettingsCardProps) {
  const { title, line, end, busy, children } = props;
  const headingId = useId();
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-labelledby={headingId} aria-busy={busy || undefined}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-stack-text">
            <h2 id={headingId} className="text-card-heading">
              {title}
            </h2>
            {line ? <p className="text-meta text-text-muted">{line}</p> : null}
          </div>
          {end}
        </div>
        {children}
      </section>
    </Card>
  );
}
// One J10 card (J10 §4): a section named by its heading, a Mist line, an action at the end, its body 14 below, busy while loading.
