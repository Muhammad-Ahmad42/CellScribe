"use client";

import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { displayName, fillTemplate } from "@/lib/format";

import type { IntegrationsWords } from "../lib/integrations-words";
import type {
  Integration,
  IntegrationKindOption,
} from "../schemas/integrations-schema";
import { ConnectionRow } from "./connection-row";

type ConnectionRowsProps = {
  rows: Integration[];
  kinds: readonly IntegrationKindOption[];
  zone: string;
  testing: readonly string[];
  words: IntegrationsWords;
  onTest: (row: Integration) => void;
};

export function ConnectionRows(props: ConnectionRowsProps) {
  const { rows, kinds, zone, testing, words, onTest } = props;
  const attention = rows.filter((each) => each.status === "needs_attention");
  return (
    <>
      {attention.map((each) => (
        <Banner key={each.id} tone="warning" icon={triangleAlertGlyph} compact>
          <strong>
            {fillTemplate(words.row.attentionLead, {
              name: displayName(each.name),
            })}
          </strong>{" "}
          {words.row.attentionLine}
        </Banner>
      ))}
      <ul className="flex flex-col gap-4">
        {rows.map((each) => (
          <ConnectionRow
            key={each.id}
            row={each}
            kindLabel={
              kinds.find((kind) => kind.kind === each.kind)?.label ?? ""
            }
            zone={zone}
            busy={testing.includes(each.id)}
            words={words}
            onTest={onTest}
          />
        ))}
      </ul>
    </>
  );
}
// A card's connections (J15 §4.4, §8): the warning banner for each that stopped answering, then one row for each connection.
