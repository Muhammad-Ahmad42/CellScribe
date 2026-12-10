# ADR 0021 · Reports (batch 3.5)

- **Status:** accepted on 27 Nov 2026 ("Approve all"), with P229 to P234 as recommended (02c §15).
- **Scope:**
  - G1 Reports, G2 Report preview, O10 New report;
  - four fixes carried from 3.4: P227's web side, F4's first row, and tests for F1's "Act with approval" and F8's draft.
- **Way of working (the user, 27 Nov 2026):** move fast and test lightly.
  - Builders run in parallel on Sonnet, one screen each, and test at 1440 and 390 with unit tests and one flow spec.
  - The lead runs one final round.
  - No deep reviews.

## Decisions

1. **The report list, preview and creation share `reports-service`:** `listReports` with G1's filters in the address, `getReport` with the run, load, cells, branding and sheets, `getSheet` with paging, and `createReport` with one key per press.
2. **O10 is a drawer loaded through `useOpenedPart`,** with React Hook Form, a draft and the unsaved guard. The reports it creates show at the top of G1's list.
3. **G2 mounts O5 for figures and opens O9 for its export.** Approving a report from G2 waits for a shared decision service (P232).
4. **"Allow sender" on F7 confirms through O13** and is withheld when the sender failed authentication (P227).
5. **The contract** gains G1's list filters, `POST …/reports`, a report's sheet rows and recipient lists, all additive.
