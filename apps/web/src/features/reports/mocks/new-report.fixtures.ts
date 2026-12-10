import { appError } from "@/lib/errors";

import type { ReportCreate } from "../schemas/new-report-schema";
import { NORTH_CLUSTER_ID } from "./groups.fixtures";
import { RAN_OPTIMISATION_ID } from "./recipient-lists.fixtures";

const request: ReportCreate = {
  period: { from: "2026-11-11", to: "2026-11-17" },
  cells: { kind: "groups", group_ids: [NORTH_CLUSTER_ID] },
  kpi_slots: null,
  recipient_list_id: RAN_OPTIMISATION_ID,
  formats: ["xlsx"],
  pdf_theme: "light",
  schedule: null,
};

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

function refused(pointer: string, detail: string, code: string) {
  return appError("validation", {
    status: 422,
    title: "The request is not valid",
    traceId: TRACE,
    fields: { [pointer]: [detail] },
    codes: { [pointer]: [code] },
  });
}

export const newReportFixtures = {
  createRequest: request,
  unknownCells: refused(
    "cells.names",
    "These cells aren't in this workspace: NR_9999_1, NR_0412_9",
    "unknown_cells",
  ),
  noAnalysedDay: refused(
    "period.from",
    "No day in this period has been analysed yet.",
    "no_analysed_day",
  ),
  listNotUsable: refused(
    "recipient_list_id",
    "That list can't receive reports yet. Choose another.",
    "list_not_usable",
  ),
};
// O10's create fixtures (O10 §6): the 11 to 17 Nov request to RAN optimisation, and the three 422 answers the contract names.
