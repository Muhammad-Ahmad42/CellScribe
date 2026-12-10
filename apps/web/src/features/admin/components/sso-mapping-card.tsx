"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { plusGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { SsoForm } from "../hooks/use-sso-form";
import type { SsoMappings } from "../hooks/use-sso-mappings";
import type { SsoWords } from "../lib/sso-words";
import type { SsoSettings } from "../schemas/sso-schema";
import { SsoMappingTable } from "./sso-mapping-table";

type SsoMappingCardProps = {
  api: SsoForm;
  settings: SsoSettings;
  mappings: SsoMappings;
  words: SsoWords;
};

export function SsoMappingCard(props: SsoMappingCardProps) {
  const { mappings, words } = props;
  const text = words.mapping;
  const titleId = useId();
  const empty = mappings.fields.length === 0;
  const { status, add, setAddButton } = mappings;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <section aria-labelledby={titleId}>
        <CardHead title={<span id={titleId}>{text.title}</span>} />
        <p className="text-meta text-text-muted">{text.line}</p>
        {empty ? (
          <div className="flex flex-col items-start gap-2">
            <span className="font-semibold">{text.emptyTitle}</span>
            <span className="text-meta text-text-muted">{text.emptyLine}</span>
          </div>
        ) : (
          <SsoMappingTable {...props} />
        )}
        <div>
          <Button ref={setAddButton} size="sm" icon={plusGlyph} onClick={add}>
            {text.add}
          </Button>
        </div>
        <VisuallyHidden role="status" key={status?.key}>
          {status?.text ?? null}
        </VisuallyHidden>
      </section>
    </Card>
  );
}
// J5's "Group mapping" card (J5 §4, §8): its line, the table or "No mappings yet", "Add a mapping", and the removal's status.
