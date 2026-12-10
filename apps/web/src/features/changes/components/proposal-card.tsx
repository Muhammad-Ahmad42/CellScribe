import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

export function ProposalCard(props: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Card asChild padding="none" className="flex flex-col pb-2">
      <section aria-labelledby={id}>
        <CardHead
          title={<span id={id}>{props.title}</span>}
          className="px-card-inline pt-card-block pb-3"
        />
        {props.children}
      </section>
    </Card>
  );
}
// One of D14's three cards (D14 §12): a section labelled by its h2 title, with its content below.
