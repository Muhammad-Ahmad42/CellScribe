"use client";

import { useState } from "react";

import { Card } from "@/components/ui/card";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { ReadView } from "@/lib/reads";

import { useStartAnalysis } from "../hooks/use-start-analysis";
import { analysedOf } from "../lib/analysed-days";
import { dayOptions, messageFor } from "../lib/start-options";
import type { StartWords } from "../lib/start-words";
import type { StartField, StartValues } from "../schemas/start-analysis-schema";
import type {
  GroupPage,
  KpiPage,
  LoadDayPage,
} from "../schemas/start-reads-schema";
import { AnalysedBanner } from "./analysed-banner";
import { CellsFieldset } from "./cells-fieldset";
import { DataFieldset } from "./data-fieldset";
import { DaysFieldset } from "./days-fieldset";
import { ExcludedCellsLine } from "./excluded-cells-line";
import { KpisFieldset } from "./kpis-fieldset";
import { StartActions } from "./start-actions";

export type StartAnalysisFormProps = {
  workspaceId: string;
  words: StartWords;
  days: LoadDayPage;
  groups: ReadView<GroupPage>;
  kpis: KpiPage;
  baseline: StartValues;
  excluded: readonly number[];
  onInclude: () => void;
};

export function StartAnalysisForm(props: StartAnalysisFormProps) {
  const { words, days, excluded } = props;
  const start = useStartAnalysis(props);
  const { api, busy } = start;
  const values = api.current;
  const [included, setIncluded] = useState(false);
  const { errors } = api.form.formState;
  const message = (field: StartField) =>
    messageFor(errors[field]?.message, words);
  const withheld = days.withheld_actions.find(
    (each) => each.action === "upload",
  );
  const analysed = analysedOf(values, days.data, excluded);
  return (
    <Card
      padding="screen"
      className="flex min-w-0 grow-2 basis-detail-main flex-col"
    >
      <form
        noValidate
        aria-labelledby="start-analysis-title"
        className="flex flex-col gap-page-region"
        onSubmit={(event) => void start.submit(event)}
      >
        <DataFieldset
          value={values.data}
          hasDays={days.data.length > 0}
          busy={busy}
          words={words.data}
          onChoose={(data) => api.set("data", data)}
        />
        <DaysFieldset
          values={values}
          options={dayOptions(days.data, words)}
          errors={{
            firstDay: message("firstDay"),
            lastDay: message("lastDay"),
          }}
          busy={busy}
          legend={words.days.legend}
          words={words.days}
          onChoose={(field, day) => api.set(field, day)}
        />
        <CellsFieldset
          values={values}
          groups={props.groups}
          errors={{
            groupId: message("groupId"),
            cellNames: message("cellNames"),
          }}
          busy={busy}
          words={words.cells}
          onSet={(field, value) => api.set(field, value)}
        />
        {excluded.length > 0 ? (
          <ExcludedCellsLine
            count={excluded.length}
            words={words.cells}
            onInclude={() => {
              setIncluded(true);
              props.onInclude();
            }}
          />
        ) : null}
        <KpisFieldset
          values={values}
          kpis={props.kpis.data}
          error={message("kpiSlots")}
          busy={busy}
          words={words}
          onKpis={(kpis) => api.set("kpis", kpis)}
          onSlots={(slots) => api.set("kpiSlots", slots)}
        />
        {analysed ? (
          <AnalysedBanner analysed={analysed} words={words.analysed} />
        ) : null}
        <StartActions
          uploads={values.data === "files"}
          uploadReason={withheld?.reason ?? null}
          busy={busy}
          banner={start.banner}
          words={words}
          onCancel={() => void start.cancel()}
        />
        <VisuallyHidden role="status">
          {busy && values.data === "loaded"
            ? words.starting
            : included
              ? words.cells.included
              : null}
        </VisuallyHidden>
      </form>
    </Card>
  );
}
// E2's form card (E2 §4): Data, the days, Cells with the cells left out, KPIs, the banner for a day already analysed, and the actions.
