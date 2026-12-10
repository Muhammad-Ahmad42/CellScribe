"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { circleAlertGlyph, searchGlyph } from "@/components/ui/icons";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import { useKpiFilter } from "../hooks/use-kpi-filter";
import { kpiLabel } from "../lib/start-options";
import type { StartWords } from "../lib/start-words";
import type { StartValues } from "../schemas/start-analysis-schema";
import type { KpiDefinition } from "../schemas/start-reads-schema";
import { StartFieldset } from "./start-fieldset";
import { StartRadio } from "./start-radio";

type KpisFieldsetProps = {
  values: StartValues;
  kpis: readonly KpiDefinition[];
  error?: string;
  busy: boolean;
  words: StartWords;
  onKpis: (value: StartValues["kpis"]) => void;
  onSlots: (slots: string[]) => void;
};

export function KpisFieldset(props: KpisFieldsetProps) {
  const { values, kpis, error, busy, words, onSlots } = props;
  const filter = useKpiFilter(kpis, words.kpis.shown);
  const chosen = new Set(values.kpiSlots);
  const toggle = (slot: string) => {
    if (busy) return;
    const next = new Set(chosen);
    if (!next.delete(slot)) next.add(slot);
    onSlots(
      kpis.map((kpi) => String(kpi.slot)).filter((each) => next.has(each)),
    );
  };
  const shared = { name: "kpis", busy, onChoose: props.onKpis } as const;
  const count = { chosen: chosen.size, total: kpis.length };
  return (
    <StartFieldset legend={words.kpis.legend} field="kpis">
      <StartRadio
        {...shared}
        value="all"
        label={words.kpis.all}
        checked={values.kpis === "all"}
      />
      <StartRadio
        {...shared}
        value="chosen"
        label={words.kpis.chosen}
        checked={values.kpis === "chosen"}
      />
      {values.kpis === "chosen" ? (
        <div data-field="kpiSlots" className="flex flex-col gap-2">
          <Field label={words.kpis.find}>
            {(control) => (
              <Input
                {...control}
                icon={searchGlyph}
                value={filter.query}
                onChange={(event) => filter.setQuery(event.target.value)}
              />
            )}
          </Field>
          <div className="flex flex-col">
            {filter.shown.map((kpi) => (
              <Checkbox
                key={kpi.slot}
                label={kpiLabel(kpi, words)}
                checked={chosen.has(String(kpi.slot))}
                aria-invalid={error ? true : undefined}
                onChange={() => toggle(String(kpi.slot))}
              />
            ))}
          </div>
          <span className="text-meta text-text-muted tabular-nums">
            {fillTemplate(words.kpis.count, count)}
          </span>
          {error ? (
            <span className="flex items-start gap-field-error text-meta text-critical">
              <Icon glyph={circleAlertGlyph} />
              {error}
            </span>
          ) : null}
          <VisuallyHidden role="status">{filter.said}</VisuallyHidden>
        </div>
      ) : null}
    </StartFieldset>
  );
}
// E2's KPIs group (E2 §4, §12): all KPIs, or chosen ones found by name, each "{name} · {unit}", with the count and its message.
