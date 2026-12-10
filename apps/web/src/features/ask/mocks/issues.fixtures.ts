import type { IssueLabel } from "../schemas/question";
import { ISSUE_NR0412 } from "./questions.fixtures";

export const issueNr0412: IssueLabel = {
  id: ISSUE_NR0412,
  cell: { id: 4182, name: "NR_0412_2", site: "0412", sector: 2, band: "n78" },
  kpi: {
    code: "pscell_change_sr",
    name: "PSCell change success",
    unit: "%",
    better: "higher",
  },
  day: "2026-11-17",
};
// Mock only: the issue D11 is opened from, issueNr0412 (DID · Examples): the fields of GET /issues/{id} the chip reads.
