"use client";

import { Field } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";

import type { CellKpi, CellPeriod, CellView } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageViewControl } from "./cell-page-view-control";

type CellPageKpiControlsProps = {
  kpis: CellKpi[];
  kpi: string;
  period: CellPeriod;
  view: CellView;
  hourly: boolean;
  words: CellPageWords["kpi"];
  onKpi: (kpi: string) => void;
  onPeriod: (period: CellPeriod) => void;
  onView: (view: CellView) => void;
};

const isPeriod = (value: string): value is CellPeriod =>
  value === "14" || value === "28" || value === "90";

const LABEL = "text-label tracking-label text-text";

export function CellPageKpiControls(props: CellPageKpiControlsProps) {
  const { kpis, kpi, period, view, hourly, words } = props;
  return (
    <div className="flex flex-wrap items-start gap-3 max-tablet:w-full max-tablet:flex-col max-tablet:items-stretch">
      <Field label={words.kpiLabel}>
        {(control) => (
          <Select
            {...control}
            options={kpis.map((each) => ({
              value: each.code,
              label: each.name,
            }))}
            value={kpi}
            onValueChange={props.onKpi}
          />
        )}
      </Field>
      <div className="flex flex-col gap-field">
        <span aria-hidden="true" className={LABEL}>
          {words.period}
        </span>
        <SegmentedControl
          aria-label={words.period}
          className="self-start"
          options={[
            { value: "14", label: words.days14 },
            { value: "28", label: words.days28 },
            { value: "90", label: words.days90 },
          ]}
          value={period}
          onChange={(value) => (isPeriod(value) ? props.onPeriod(value) : null)}
        />
      </div>
      <div className="flex flex-col gap-field">
        <span aria-hidden="true" className={LABEL}>
          {words.view}
        </span>
        <CellPageViewControl
          value={view}
          hourly={hourly}
          words={words}
          onChange={props.onView}
        />
      </div>
    </div>
  );
}
// D5's KPI card controls (D5 §4, §7): the KPI select, the period and the view, labelled, wrapping and stacking on phones.
