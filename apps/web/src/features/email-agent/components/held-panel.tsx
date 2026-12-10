"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";

import { HeldPanelBody, type HeldPanelProps } from "./held-panel-body";

type HeldAsideProps = HeldPanelProps & { onClose: () => void };

export function HeldAside(props: HeldAsideProps) {
  const { words, selected, onClose } = props;
  const headingId = useId();
  return (
    <Card
      asChild
      padding="side"
      className="flex min-w-0 grow basis-detail-side flex-col gap-card-loose"
    >
      <aside
        aria-labelledby={headingId}
        aria-busy={props.read.resource.status === "loading" || undefined}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={headingId} className="text-card-heading">
            {words.panel.title}
          </h2>
          {selected === null ? null : (
            <IconButton
              size="sm"
              icon={xGlyph}
              label={words.panel.close}
              onClick={onClose}
            />
          )}
        </div>
        <HeldPanelBody {...props} />
      </aside>
    </Card>
  );
}
// F7's detail beside the list (F7 §4): one side Card with "Held email" and its close button, then what the panel holds.
