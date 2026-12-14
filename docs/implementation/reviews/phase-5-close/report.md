# Report · batches 5.4 to 5.8 and Phase 6.1 · 14 Dec 2026

Built in one day with parallel agents, at the user's instruction. Decisions are in ADR 0037, and the gaps are B160 to B167.

## 1. What was done

- **5.4 AI:**
  - the Gemini gateway with recorded and scripted adapters;
  - the metered call with a budget and a 90-day cache;
  - the facts packet with getFact and listFactRows;
  - the number checker and the fixed-template fallback;
  - the `notes` job;
  - getNote, updateNote and listNotes;
  - the hand-off from analysis.
- **5.5 Workflow:**
  - approvals, with list, count, summary, rules, reasons and decide;
  - labels and approvers;
  - reminders and expiry;
  - the audit reads, verify and export.
- **5.6 Delivery:**
  - the `notify`, `report` and `send` jobs;
  - the daily report as a stored PDF;
  - M4, M9 and M10 over SMTP;
  - the report routes and notification preferences.
- **5.7 Email agent:**
  - a LangGraph graph: classify, release rules, plan, tools, draft and release;
  - reply approval and sending in the original thread;
  - the email, run, reply and settings routes.
- **5.8 Administration:**
  - organisations, workspaces, memberships, users, invitations and roles;
  - `/v1/me`;
  - settings, setup, preferences and library actions;
  - support grants and identity sync;
  - the operator command;
  - branding with logo checks;
  - service health.
- **Excel:** XLSX loads and site lists.
- **6.1 Live web:**
  - Keycloak sign-in with PKCE and a server-side `/api` forwarder;
  - every built feature's live service checked against the API.
- **Migrations:** `p54_01` to `p58_11`, in one chain.
- **Contract:** one run for 5.4 to 5.8.

## 2. Evidence

- **API:**
  - ruff is clean, and mypy is clean on 1,133 files;
  - **798 unit tests** pass, plus 1 expected failure (B133);
  - the full database suite gave **984 passed, 6 failed and 1 skipped**. The 6 were then fixed or passed on a rerun: the 2 scheduler tests now pass, and the 2 delivery and 2 identity-sync tests passed on a clean rerun.
- **Contract:** 236 tests pass.
- **Web:** typecheck and lint are clean; **3,382 unit tests** in 528 files pass; `seed:check` passes 2.
- **End-to-end run on the local stack**, through the web app's sign-in and the `/api` forwarder:
  - API, worker, scheduler, Postgres, Keycloak, ClamAV and Mailpit;
  - the scripts are in the session scratchpad, not in the repository.

  The run's steps:
  1. Layla (workspace admin) signs in through Keycloak, and `/v1/me` answers 200.
  2. A 30-day CSV for 6 cells is uploaded (202), scanned, and loaded with health 100.
  3. Analysis runs all 8 steps for 13 Dec. It finds the 2 planted problems, both critical: RRC setup success at 82 % against a normal of 99.49 %, and the call drop rate at 4.5 %. Evidence points at row 181 of the uploaded file.
  4. Notes are written with the fixed template (no Gemini key in this run), and the number check passes 10 of 10.
  5. Layla's attempt to approve is refused with 403 and the required roles: Manager or Reviewer.
  6. Bilal (manager) sees 3 notes waiting, approves one, and the note becomes `approved`.
  7. The daily report for 13 Dec is built, and its PDF downloads at 33 KB with both issues.
- **Found and fixed during the run:**
  - the seed's demo files held every upload (B160, settled by hand on the local database);
  - the PDF title overlapped the date.
- **Not run:**
  - Gemini itself, which needs the user's key in `infra/.env`;
  - real inbound email through the mail edge;
  - browser rendering of every screen.

## 3. Decisions for the user

- **B167:** run the cut security reviews and QA before any release. Recommendation: yes, before Phase 8.
- **B160:** fix the seed's demo files. Recommendation: move them to their own demo source.

## 4. Problems found

- **Seed:** the demo files deadlock new uploads (B160).
- **Migrations that rewrote earlier functions:**
  - `p58_06` undid `p3_25`'s row locks, and was fixed in place;
  - `p58_04` named an audit event differently from the contract, and was fixed.

## 5. Next

1. Put the Gemini key in `infra/.env` and start the stack with `docs/run-live.md`; the notes then come from Gemini.
2. Then the gaps in B160 to B166, the cut reviews in B167, and Phase 7 and Phase 8.

## 6. Files

Too many to list, so here they are by area:
- `apps/api/src/cellscribe/modules/{ai,workflow,delivery,agent,admin}/**`;
- `integrations/{model_gateway,mail,keycloak}/**`;
- `core/{text,access,idempotency,events}`;
- migrations `p54_*` to `p58_*`;
- `apps/web/src/app/api/**`, `lib/session/server/**` and the features' `*.http.ts` with their tests;
- `packages/contracts/**`;
- `infra/env.example`, `infra/compose.yaml` and the Keycloak realm;
- `docs/run-live.md`;
- ADR 0037, the board, the backlog and `PROGRESS.md`.

# Report for batches 5.4 to 5.8 and Phase 6.1: what was built, the evidence, the end-to-end run and the gaps.
