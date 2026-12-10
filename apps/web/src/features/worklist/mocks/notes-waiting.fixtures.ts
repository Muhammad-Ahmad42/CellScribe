import type { NoteListItem, NotePage } from "../lib/worklist-types";

const REQUESTED = "2026-11-18T03:40:00Z";

type Spec = [
  id: string,
  issueId: string,
  cell: string,
  kpi: string,
  check: [matched: number, total: number],
  approver: string,
];

const item = ([id, issueId, cell, kpi, [matched, total], approver]: Spec) =>
  ({
    id,
    issue_id: issueId,
    cell_name: cell,
    kpi_short_name: kpi,
    number_check: { matched, total, held_back: total - matched },
    approver_name: approver,
    waiting_for_you: approver === "Muhammad Aziz",
    requested_at: REQUESTED,
  }) satisfies NoteListItem;

const SPECS: Spec[] = [
  [
    "019a8c41-7b22-7c33-8d44-9e55af66b701",
    "019a8c3e-5f12-7b40-9c1e-2d7f4a6b8e01",
    "NR_0412_2",
    "PSCell change",
    [5, 5],
    "Muhammad Aziz",
  ],
  [
    "019a8c41-8c33-7d44-9e55-af66b077c702",
    "019a8c3e-6a23-7c41-8d2f-3e8a5b7c9f02",
    "NR_0388_1",
    "RRC setup",
    [3, 4],
    "RAN optimisation",
  ],
  [
    "019a8c41-9d44-7e55-af66-b077c188d703",
    "019a8c3e-ae67-7085-8263-72ce9fb0d206",
    "NR_0415_1",
    "DL throughput",
    [5, 5],
    "Transport team",
  ],
  [
    "019a8c41-ae55-7f66-b077-c188d299e704",
    "019a8c3e-7b34-7d52-9e30-4f9b6c8daf03",
    "NR_0291_3",
    "DL throughput",
    [4, 4],
    "RAN optimisation",
  ],
  [
    "019a8c41-bf66-7077-8188-d299e3aaf705",
    "019a8c3e-bf78-7196-9374-83dfa0c1e307",
    "NR_0416_2",
    "SgNB addition",
    [6, 6],
    "Transport team",
  ],
  [
    "019a8c41-c077-7188-9299-e3aa04bb0706",
    "019a8c3e-c089-72a7-a485-94e0b1d2f408",
    "NR_0502_1",
    "Call setup",
    [3, 3],
    "RAN optimisation",
  ],
];

export const waitingRun17Nov: NotePage = {
  checked_at: "2026-11-18T05:40:00Z",
  data: SPECS.map(item),
  next_cursor: null,
};
// E6's six notes waiting for review on the 17 Nov run (the contract's NotesWaitingRun17Nov), one for the Manager.
