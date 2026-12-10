import { useId } from "react";

import { Card } from "@/components/ui/card";

type RunPendingCardProps = { title: string; line: string };

export function RunPendingCard({ title, line }: RunPendingCardProps) {
  const headingId = useId();
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {title}
        </h2>
        <span className="text-secondary text-text-muted">{line}</span>
      </section>
    </Card>
  );
}
// A card whose content comes later (F3 §8): its title and "Shown once CellScribe gets there." in Mist while the run is processing.
