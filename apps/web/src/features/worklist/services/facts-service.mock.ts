import { appError } from "@/lib/errors";

import type { Fact } from "../lib/worklist-types";
import { everyRow, pageOf, slice } from "../mocks/fact-builders";
import { baseFacts } from "../mocks/facts.fixtures";
import { GONE_AT, GONE_ID, moreFacts } from "../mocks/facts-more.fixtures";
import { failIf, failWith, read, variant } from "../mocks/mock-reads";
import { worklistProblems } from "../mocks/worklist-problems";
import type { WorklistVariant } from "../mocks/variants";
import type { FactsService } from "./facts-service";

const { pscell17Nov } = baseFacts;

const BY_VARIANT: Partial<Record<WorklistVariant, Fact>> = {
  factBaseline: baseFacts.normalNr04122,
  factCount: moreFacts.episodeCells17Nov,
  factAggregate: baseFacts.availabilityNorthWeek46,
  factAlarm: moreFacts.alarm0412,
  factChange: moreFacts.changeChg2291,
  factApproximate: moreFacts.approximate,
  factMissingValue: moreFacts.missingValue,
  factReplaced: moreFacts.replaced,
  factFileRemoved: moreFacts.fileRemoved,
  factRowsRemoved: moreFacts.rowsRemoved,
};

const KNOWN: readonly Fact[] = [
  pscell17Nov,
  baseFacts.normalNr04122,
  baseFacts.availabilityNorthWeek46,
  ...Object.values(moreFacts),
];

const KIND_DEFAULT: Record<string, Fact> = {
  kpi_value: pscell17Nov,
  baseline: baseFacts.normalNr04122,
  aggregate: baseFacts.availabilityNorthWeek46,
  count: moreFacts.episodeCells17Nov,
  alarm: moreFacts.alarm0412,
  change: moreFacts.changeChg2291,
};

const gone = () =>
  appError("not_found", {
    status: 410,
    type: "/problems/fact-removed",
    title: "No longer kept",
    detail: GONE_AT,
    traceId: "5b7d9f1a3c4e6a8b0d2f4a6c8e0b1d3f",
  });

function known(factId: string): Fact {
  const chosen = variant();
  if (factId === pscell17Nov.id && chosen === "factGone") throw gone();
  if (factId === GONE_ID) throw gone();
  if (factId === pscell17Nov.id && chosen === "factNotFound") {
    return failWith(worklistProblems.notFound);
  }
  const exact = KNOWN.find((fact) => fact.id === factId);
  const swapped = factId === pscell17Nov.id && chosen && BY_VARIANT[chosen];
  const fact = swapped || exact || KIND_DEFAULT[factId.split(".")[0] ?? ""];
  return fact ?? failWith(worklistProblems.notFound);
}

export const factsService: FactsService = {
  getFact: (workspaceId, factId) =>
    read(workspaceId, () => structuredClone(known(factId)), {
      partial: moreFacts.partialDay,
    }),
  listRows: (workspaceId, factId, cursor) =>
    read(workspaceId, () => {
      failIf("factMoreFails");
      const fact = known(factId);
      const every = everyRow.get(fact.id) ?? [];
      const columns = fact.rows?.columns ?? [];
      const page = pageOf(columns, [], every.length);
      return structuredClone(slice(page, cursor, every));
    }),
};
// The mock facts service: each known fact by its ID, a fact of any kind's default for another ID, 404 for any other, 410 once removed.
