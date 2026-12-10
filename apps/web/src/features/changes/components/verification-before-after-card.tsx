"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSlot } from "@/components/ui/filter-slot";
import type { PartErrorWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { FilterSelect } from "@/components/ui/filter-select";
import { SegmentedControl } from "@/components/ui/segmented-control";

import type { VerificationQuery } from "../hooks/use-verification-query";
import type { ChangeDetail, Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationBeforeAfterBody } from "./verification-before-after-body";

type VerificationBeforeAfterCardProps = {
  change: ChangeDetail;
  verification: Verification | null;
  kpiCode: string | null;
  query: VerificationQuery;
  zone: string;
  words: VerificationWords;
  access: PartErrorWords;
};

export function VerificationBeforeAfterCard(
  props: VerificationBeforeAfterCardProps,
) {
  const { verification, kpiCode, query, words } = props;
  const { beforeAfter } = words;
  const options = (verification?.kpis ?? []).map((row) => ({
    value: row.kpi.code,
    label: row.kpi.name,
  }));
  const target = verification?.kpis.find((row) => row.role === "target");
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={beforeAfter.title}>
        <CardHead title={beforeAfter.title} className="flex-wrap">
          {verification ? (
            <FilterBar className="max-tablet:w-full">
              <FilterSelect
                label={beforeAfter.kpiLabel}
                options={options}
                value={kpiCode ?? ""}
                onValueChange={(code) =>
                  query.setKpi(code, target?.kpi.code ?? null)
                }
              />
              <FilterSlot>
                <SegmentedControl
                  aria-label={beforeAfter.view}
                  options={[
                    { value: "chart", label: beforeAfter.chart },
                    { value: "table", label: beforeAfter.table },
                  ]}
                  value={query.view}
                  onChange={(view) =>
                    query.setView(view === "table" ? "table" : "chart")
                  }
                />
              </FilterSlot>
            </FilterBar>
          ) : null}
        </CardHead>
        <VerificationBeforeAfterBody {...props} />
      </section>
    </Card>
  );
}
// D10's Before and after (D10 §4): the KPI choice, the chart or table switch, then the headline and chart.
