"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { ActionButton } from "@/components/ui/action-button";
import { Banner } from "@/components/ui/banner";
import { IconTile } from "@/components/ui/icon-tile";
import { circleXGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { displayName, fillTemplate } from "@/lib/format";

import { categoryIcon, statusLook, testedLine } from "../lib/integrations-view";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { Integration } from "../schemas/integrations-schema";

type ConnectionRowProps = {
  row: Integration;
  kindLabel: string;
  zone: string;
  busy: boolean;
  words: IntegrationsWords;
  onTest: (row: Integration) => void;
};

export function ConnectionRow(props: ConnectionRowProps) {
  const { row, kindLabel, zone, busy, words, onTest } = props;
  const look = statusLook(row.status);
  const name = displayName(row.name);
  const allowed = row.allowed_actions.includes("test");
  const reason = row.withheld_actions.find((each) => each.action === "test");
  return (
    <li className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 max-tablet:flex-col max-tablet:items-start">
        <IconTile icon={categoryIcon(row.category)} />
        <div className="flex min-w-0 grow basis-0 flex-col max-tablet:basis-auto">
          <Tooltip content={name} describes>
            <span
              tabIndex={0}
              className="block truncate font-semibold focus-visible:focus-ring"
            >
              {name}
            </span>
          </Tooltip>
          <span className="text-secondary text-text-muted">
            {kindLabel}
            {row.secret_set ? ` · ${words.row.secretSaved}` : ""}
          </span>
        </div>
        <Pill tone={look.tone} icon={look.icon}>
          {words.row[look.word]}
        </Pill>
        <span className="text-secondary text-text-muted tabular-nums">
          {testedLine(row, zone, words.row)}
        </span>
        <ActionButton
          size="sm"
          className="max-tablet:w-full"
          allowed={allowed && !busy}
          reason={reason?.reason}
          loading={busy}
          aria-label={fillTemplate(words.row.testName, { name })}
          onClick={() => onTest(row)}
        >
          {words.row.test}
        </ActionButton>
      </div>
      {row.status === "needs_attention" ? (
        <Banner tone="critical" icon={circleXGlyph} role="alert" compact>
          {row.last_failure ??
            fillTemplate(words.row.failureFallback, { name })}
        </Banner>
      ) : null}
    </li>
  );
}
// One connection (J15 §4): its tile, name and kind, status Pill, last test and Test, and a critical Banner when it didn't answer.
