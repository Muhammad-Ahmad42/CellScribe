# Batch 3.9 · the contract (D13, D14)

Written 7 Dec 2026. Additive only. Import `components["schemas"]["<Name>"]`, `operations["<operationId>"]` and the `<name>Values` arrays from `@cellscribe/contracts`. All paths sit under `/v1/workspaces/{ws}`.

| operationId | Method and path | Needs | 2xx | Errors beyond 401, 403, 404, 429, 5XX |
| --- | --- | --- | --- | --- |
| `listEnergySavings` (D13) | GET `/energy-savings?sort=&limit=&cursor=` | `energy_savings.read`, flag `energy_advisor` | 200 `EnergySavingPage` | 422 |
| `createChangeProposal` (D13) | POST `/change-proposals`, `ChangeProposalCreate`, `Idempotency-Key` | `change_proposals.create`, flag `change_proposals` | 201 `ChangeProposalCreated` | 409 `ProposalExistsProblem` (`proposal_id`), 422 |
| `getChangeProposal` (D14) | GET `/change-proposals/{proposalId}` | `change_proposals.read`, flag `change_proposals` | 200 `ChangeProposal`, `ETag` | none |
| `decideApproval` (D14, existing) | POST `/approvals/{approval.id}/decision`, `Idempotency-Key` | `approvals.decide.change_draft` | 200 `Approval` | 409, 412, 422 |

- **Types:** `EnergySavingPage`, `EnergyCandidate`, `EnergyCandidateKind`, `EnergyWindow`, `Guardrail`, `GuardrailState`, `ChangeProposal`, `ChangeProposalStatus`, `ChangeProposalApproval`, `ChangeProposalDecision`, `ProposalCell`, `ParameterChange`, `ChangeProposalCreate`, `ChangeProposalCreated`, `ProposalExistsProblem`, `ApprovalDecision`.
- **Decision body** (`content_hash` is `approval.content_hash`; no `If-Match`): `{ decision: "approved", content_hash }`, or `{ decision: "rejected", content_hash, reason_code, note? }`. `note` is up to 500 characters and required with `other`. D14 §6's `reason` is not a field. The answer is an `Approval`, so reload the proposal.

## Proposed

1. `sort` is `cell` (default) or `-cell`, for D13 §4's `?sort=`.
2. The energy page carries `stale` (`StaleMark`): the API judges the 26 hours, as on other pages.
3. `proposal_id` is set only while the proposal waits, and `allowed_actions` is then empty. No spec says what a candidate shows after a decision.
4. The proposal has `window` (D14 §4 shows it; §6 omits it). The rollback card's "when to use it" line has no field: it is the web's copy.
5. Window hours are 0 to 23 in the workspace's zone; weekdays are 1 (Monday) to 7, as schedules.
6. Parameter values are text without their unit; `unit` may be null. Sample parameters: "Cell sleep mode", "Sleep window" (D14-Q3).
7. `partial` is the shared `PartialMark`, with `missing` naming the KPIs.
8. Disabled buttons come from `withheld_actions` (`author_cannot_approve`, `missing_capability`); a button in neither list is hidden.
9. Reject reasons for `change_draft` are `figure_wrong`, `not_enough_evidence`, `other` (D14-Q5). No new code.

## For the web (not changed here)

- O7 does not know `change_draft` yet: `lib/approvals/reject-reasons.ts` (`REJECT_SUBJECTS`), `reject-words.ts` and its messages, and `mocks/approval-reasons.fixtures.ts` (the mock serves only `mvp` and `v1`).
- E7's mock change draft (`features/approvals/mocks/approval-others.ts`) opens proposal `019a8d27-8172-73a4-95b6-2b3c4d5e6f78`; the D14 mock should answer that ID.

## Results

147 contract tests pass (17 files, including the generated-types check); the contracts typecheck and the rule checks are clean. The web was not typechecked.
