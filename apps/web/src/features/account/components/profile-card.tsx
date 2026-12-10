import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

type ProfileCardProps = {
  title: string;
  busy?: boolean;
  children: ReactNode;
};

export function ProfileCard({ title, busy, children }: ProfileCardProps) {
  const id = useId();
  return (
    <Card asChild padding="screen">
      <section
        aria-labelledby={id}
        aria-busy={busy || undefined}
        className="flex flex-col gap-4"
      >
        <CardHead id={id} title={title} />
        {children}
      </section>
    </Card>
  );
}
// One of J1's cards (J1 §4, §12): a section labelled by its heading, the screens' padding, its rows 16 apart.
