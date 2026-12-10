"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";
import type { ReadView } from "@/lib/reads";

import type { KpiPage } from "../schemas/choices-schema";
import { errorOf, type FieldsProps } from "./new-report-fields";
import { NewReportChoice } from "./new-report-choice";
import { FieldMessage } from "./field-message";
import { NewReportFieldset } from "./new-report-fieldset";

type KpiFieldsProps = FieldsProps & { kpis: ReadView<KpiPage> };

export function KpiFields(props: KpiFieldsProps) {
  const { values, errors, busy, words, kpis, set } = props;
  const text = words.kpis;
  const { resource } = kpis;
  const list = resource.data?.data ?? [];
  const chosen = new Set(values.kpiSlots);
  const toggle = (slot: string) => {
    if (busy) return;
    const next = new Set(chosen);
    if (!next.delete(slot)) next.add(slot);
    set(
      "kpiSlots",
      list.map((kpi) => String(kpi.slot)).filter((s) => next.has(s)),
    );
  };
  const failed = resource.status === "error";
  const loading = resource.status === "idle" || resource.status === "loading";
  const error = errorOf(errors, "kpiSlots");
  return (
    <NewReportFieldset legend={text.legend} field="kpis">
      <NewReportChoice
        name="kpis"
        label={text.all}
        checked={values.kpis === "all"}
        busy={busy}
        onChoose={() => set("kpis", "all")}
      />
      <NewReportChoice
        name="kpis"
        label={text.chosen}
        checked={values.kpis === "chosen"}
        busy={busy}
        reason={failed ? text.failed : null}
        extra={
          failed ? (
            <Button kind="tertiary" size="sm" onClick={kpis.retry}>
              {text.retry}
            </Button>
          ) : null
        }
        onChoose={() => set("kpis", "chosen")}
      />
      {values.kpis === "chosen" ? (
        <div
          data-field="kpiSlots"
          aria-busy={loading || undefined}
          className="flex flex-col ps-6"
        >
          {loading
            ? [1, 2, 3, 4, 5, 6, 7].map((row) => (
                <Skeleton key={row} className="my-1 h-6" />
              ))
            : list.map((kpi) => (
                <Checkbox
                  key={kpi.slot}
                  label={fillTemplate(text.label, {
                    name: kpi.name,
                    unit: kpi.unit,
                  })}
                  checked={chosen.has(String(kpi.slot))}
                  aria-invalid={error ? true : undefined}
                  onChange={() => toggle(String(kpi.slot))}
                />
              ))}
          <span className="text-meta text-text-muted tabular-nums">
            {fillTemplate(text.count, {
              chosen: chosen.size,
              total: list.length,
            })}
          </span>
          {error ? <FieldMessage message={error} /> : null}
        </div>
      ) : null}
    </NewReportFieldset>
  );
}
// O10's KPIs group (O10 §4, §8): all KPIs, or one checkbox per KPI as "{name} · {unit}" with the count and its message.
