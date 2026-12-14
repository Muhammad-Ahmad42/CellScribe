# ADR 0037 · AI, workflow, delivery, the email agent, administration and the live web (batches 5.4 to 5.8 and 6.1)

- **Status:** proposed. Built on 14 Dec 2026 at the user's instruction: "continue and complete it ... not mock, we need to functional it", with parallel agents, and "not too much QA and security". Every choice below is the recommended option of its brief.
- **Scope:**
  - **5.4:** model gateway, facts packet, number checker, notes.
  - **5.5:** approvals, labels, audit reads.
  - **5.6:** reports, PDF, notification emails.
  - **5.7:** the email agent.
  - **5.8:** organisations, people, settings, support, branding, health.
  - **6.1:** the web app on the live API.
- **Way of working:** ADR 0034's gates were kept: a migration gate and one contract run for all five briefs. Then came parts in parallel, one cross-module integration pass and three web passes. The Opus security reviews and the QA checks were cut to the agents' own tests and one end-to-end run (B167).

## Packages (the user's yes of 14 Dec 2026)

| Package | Version | Licence | For |
|---|---|---|---|
| openpyxl, defusedxml (types-openpyxl, dev) | 3.1.5, 0.7.1 | MIT, PSF | XLSX loads and site lists |
| Jinja2 | 3.1.6 | BSD-3 | email templates |
| ReportLab, Pillow | 5.1.3, 13.0.0 | BSD, MIT-CMU | report PDFs, logo checks |
| LangGraph, langgraph-checkpoint-postgres, psycopg-pool | 1.3.3, 3.3.0, 3.3.4 | MIT, MIT, LGPL-3.0 | the email agent |
| Hypothesis, sortedcontainers (dev) | 6.173.3, 2.4.0 | MPL-2.0, Apache-2.0 | property tests |
| Inter font | 4.1 | OFL-1.1 | report PDFs (`modules/delivery/reports/fonts/SOURCE.md`) |

LangSmith comes with LangGraph. Its tracing stays off: no LangSmith variable is set.

## Decisions (all proposed)

1. **Gemini adapter.** It calls the Generative Language API with an API key, at temperature 0, with JSON-schema output, a 30 s timeout and one retry. Recorded and scripted adapters serve tests. Vertex, OpenAI-compatible hosts and failover wait (B161).
2. **Code writes every figure.** The model returns text segments and fact keys, and code writes each figure from the packet. The checker reads every number. A person's unmatched figure is held. Two tries, then the fixed template with the facts table.
3. **Spend.** Each workspace has a daily budget. Holdable calls wait at 100 %, and every call stops at 120 %. An `ok` output is reused for 90 days within one workspace, and a reuse costs nothing.
4. **Run hand-off.** After `find_causes`, the run enqueues `notes`. The run finishes, and `notify` is sent, only after the notes are written. A dead notes job shows the run as failed, and retrying the run retries the notes job.
5. **Approvals.**
   - A note goes to approval at each of its versions.
   - `decideApproval` checks ai's `check_decision` (P61, P167) under the note's lock. A stale hash answers 412, and an approval already decided answers 409.
   - Only a manager or a reviewer may decide on a critical note.
6. **Reports.** The daily report is built once per run as a PDF and stored. It goes by email only to a recipient list, and the list routes wait (B163).
7. **Email agent.** It runs on LangGraph with a Postgres checkpointer under row-level security. Tool plans are checked in code, email text is quoted and escaped, and every reply waits for an engineer. An approved reply goes out in its thread.
8. **Administration.**
   - Idempotency keys are scoped to a person on organisation and person routes.
   - Support staff get read-only access through an allowlist.
   - The Keycloak identity sync uses a confidential client whose secret comes from the environment only.
9. **Database fixes by the orchestrator:**
   - `p58_10` adds `core.current_organisation_id()` for jobs.
   - `p58_11` adds `core.apply_current_zone()`, so the zone switch applies only its own workspace's zone.
   - `p58_04` writes `invitation.reissued`, the contract's name.
10. **Web on the live API.**
    - A server-side `/api` forwarder holds the Keycloak session in an encrypted cookie, with the authorization code flow and PKCE.
    - Each feature's live service follows the contract.
    - An operation the API does not serve yet shows the shared error state. It never shows made-up data.
11. **Seed subjects.** The seed writes each person's ID as the sign-in subject, so Keycloak users created with the same ID sign in with no further step.

## Consequences

- One end-to-end run on the local stack passed, from sign-in to the report PDF (`reviews/phase-5-close/report.md`).
- Before release, the cut reviews (B167) and the gaps B160 to B166 remain.

# Batches 5.4 to 5.8 and 6.1: packages, decisions and the reduced review, all proposed.
