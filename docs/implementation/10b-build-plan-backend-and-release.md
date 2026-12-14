# Build plan, part 2: backend, integration, field app and release

Step 1D · 20 Nov 2026. Phases 4 to 8. Part 1, [10](10-build-plan.md), sets how every batch runs (§1), the opening consultation (§2) and the frontend phases. Estimates are rough working days, about ±30 %.

## 1. Phase 4 · Backend foundation

| Batch | Scope | Depends on | Builder · reviewers | Done when | Estimate |
| --- | --- | --- | --- | --- | --- |
| 4.1 | The FastAPI scaffold with `uv`, ruff, mypy and pytest; Docker Compose with PostgreSQL 18 and pgvector, Keycloak, Mailpit and the proxy; the container versions checked and recorded (ADR 0006, "Not checked yet") | The user's approval to install `uv` and pull the images | Opus · security review | `uv run ruff check .`, `mypy .` and `pytest -q` pass; `docker compose up` brings every service up healthy | 1 day |
| 4.2 | Schema and migrations from the database design with 07b's changes, the database roles, forced row-level security with the tenant policy, the definer functions of 07b §3, and the audit chain | 4.1; the consultation's tenancy answers | Opus · security review | Migrations run up and down; isolation tests prove one workspace never reads another's rows; the audit chain verifies | 2 to 3 days |
| 4.3 | The Keycloak realm as code, the token checks and `/v1/me`, the capability registry and its enforcement, and the email theme for M2 and M3 generated from `packages/emails` with its drift check (C15, B22) | 4.2; 3.7 | Opus · security review | A request without a capability gets 403, a non-member 404; M2 and M3 render from the generated theme | 1 to 2 days |
| 4.4 | The job queue and scheduler, Server-Sent Events with the outbox and replay, the storage interface with signed links, idempotency and ETags | 4.2 | Opus · Opus review | Jobs retry and dedupe; the event stream replays from `Last-Event-ID`; a repeated `Idempotency-Key` returns the first answer | 1 to 2 days |
| 4.5 | Seed data shared with the frontend fixtures (one source for both), with the clock of the fixtures | 4.2; 2.5 | Sonnet · Opus review | The seed loads the fixtures' workspaces, people and records; the mock and live reads return the same shapes | ½ day |

**Phase 4: about 6 to 8 working days.**

## 2. Phase 5 · Backend modules

In dependency order, each with its endpoints, jobs, tests and contract tests [MP 10]. The contract (`packages/contracts`) is updated first in each batch by the `api-contract-keeper`; the mock services already follow it.

From 11 Dec 2026 (ADR 0034) the builder column below reads differently: Opus 5.5 orchestrates and Sonnet 5.5 specialists build each batch's parts in parallel after a migration gate and a contract gate; the security review (Opus) stays on the batches marked "security review", and the others get the QA engineer's check. The live state is in `phase-5-board.md`.

| Batch | Module | Main specs served | Builder · reviewers | Estimate |
| --- | --- | --- | --- | --- |
| 5.1 | intake: mailboxes, the gate, files, the hosted mailbox's edge (P36) | E3, E4, F7, J7 | Opus · security review | 3 to 4 days |
| 5.2 | normalisation and data health: the KPI catalogue, column maps, loads, health scores | E4, J6, J8 | Opus · Opus review | 3 to 4 days |
| 5.3 | analysis: baselines, episodes, ranking, fault signatures | E6, D4, D7 | Opus · Opus review | 5 to 7 days |
| 5.4 | AI: the model gateway, the facts packet, the number checker, notes, the golden set | D4, E6, F5, O5 | Opus · security review | 4 to 6 days |
| 5.5 | workflow: approvals, feedback, labels, the audit read | E7, O7, O8, J14 | Opus · security review | 3 to 4 days |
| 5.6 | delivery: reports, recipient lists, schedules, alerts, the ten emails, notifications | G1, G2, J11, J12, M1 to M10, O3 | Opus; Sonnet for standard endpoints · Opus review | 3 to 4 days |
| 5.7 | the email agent: states, release rules, replies, complaints, quarantine | F1 to F8, J10 | Opus · security review | 5 to 7 days |
| 5.8 | administration: workspaces, memberships, users, settings, branding, service health, support grants | I1, I2, J1 to J4, J6, J13, J20, J21 | Sonnet for lists; Opus for grants · security review | 3 to 4 days |
| 5.R | The radio API trial on two test phones with different chipsets: the telephony readings K4 needs, and which phones report NR and neighbours (P118) [PLAN · Roadmap; Next steps] | K4's module, as a spike | Opus · Opus review | 1 to 2 days |
| 5.9 | V1 modules, then V2 | The V1 and V2 screens of 3.8 and 3.9; the field app's API (06c §5.4) | Opus and Sonnet as above | 10 to 15 days (V1), 3 to 5 (V2) |

**Phase 5, MVP modules (5.1 to 5.8): about 29 to 40 working days.** V1 and V2 modules add about 13 to 20.

## 3. Phase 6 · Integration

| Batch | Scope | Builder · reviewers | Estimate |
| --- | --- | --- | --- |
| 6.1 | Each feature's services switch from the mock files to the Axios files behind its flag; stores and components do not change [MP 10] | Sonnet per feature; Opus for the session and the data layer · Opus review | 3 to 4 days |
| 6.2 | The live updates wired to the event stream | Opus · Opus review | 1 to 2 days |
| 6.3 | End-to-end flows: the morning flow, the email agent, approvals and report delivery, on Docker Compose with Mailpit | Opus with the `qa-engineer` · design and security review | 2 to 3 days |

**Phase 6: about 6 to 9 working days.**

## 4. Phase 7 · Field app (V1)

Built as 06c sets out, with K1 to K9 and the V1 API of 5.9.

| Batch | Scope | Depends on | Builder · reviewers | Estimate |
| --- | --- | --- | --- | --- |
| 7.1 | The Expo app: SDK and package versions pinned with `npx expo install` and recorded; expo-router; NativeWind checked (P94); `packages/tokens`' phone theme; the phone kit; a development build | The user's approval of the installs and an Expo account for EAS | Opus · design review | 2 to 3 days |
| 7.2 | Sign-in and enrolment (K1, P86 to P90) and settings (K9); the device endpoints | 7.1; 5.9's device endpoints | Opus · security review | 2 to 3 days |
| 7.3 | Visits and sync: K2, K3, K8; the encrypted store and the sync engine | 7.2 | Opus · Opus review | 3 to 4 days |
| 7.4 | The Kotlin telephony module, location, and the radio view K4 | 7.3 | Opus · Opus review | 3 to 4 days |
| 7.5 | Tests and results: K5, K6; then change validation K7 | 7.4 | Opus; Sonnet for K6 · Opus review | 3 to 4 days |
| 7.6 | EAS builds and the internal testing track; the radio API trial ran earlier, as batch 5.R (P118) [PLAN · Roadmap; Next steps] | 7.5; two Android phones | Opus · security review | 1 to 2 days |

**Phase 7: about 14 to 20 working days**, plus waiting for real phones and the store's review.

## 5. Phase 8 · Hardening and release

| Batch | Scope | Builder · reviewers | Estimate |
| --- | --- | --- | --- |
| 8.1 | The full security review, with fixes; the security tests themselves run in each module's batch and in full at 6.3, as the Product plan's weeks 11 and 12 ask [11 §1] | Opus · security review | 2 to 3 days |
| 8.2 | Performance budgets and the accessibility audit, with fixes | Opus; Sonnet for fixes · design review | 2 to 3 days |
| 8.3 | Observability (traces, metrics, logs, error reports) and backups | Opus · Opus review | 1 to 2 days |
| 8.4 | The SaaS deployment, the self-hosted package and the signed licence | Opus · security review | 2 to 3 days |

**Phase 8: about 7 to 11 working days.**

## 6. The whole schedule

| Phase | Working days |
| --- | --- |
| The architect consultation | 1 |
| 2 · Frontend foundation | 4 to 6 |
| 3 · Screens on demo data | 15 to 19 |
| 4 · Backend foundation | 6 to 8 |
| 5 · Backend modules (MVP) | 29 to 40 |
| 6 · Integration | 6 to 9 |
| **The MVP, end to end** | **about 61 to 83** |
| 5.9 · V1 and V2 modules | 13 to 20 |
| 7 · Field app | 14 to 20 |
| 8 · Hardening and release | 7 to 11 |
| **Everything** | **about 95 to 134** |

- About 60 batches, each ending in a report and the user's approval; most take a day.
- With reviews within a day, the MVP takes roughly 3 to 4 months of calendar time and everything roughly 5 to 7, depending mostly on usage limits and review rounds.
- The order allows some overlap: Phase 4 can start once Phase 2's contract package exists, while Phase 3 continues; the plan keeps them in sequence unless the user approves running both.

## 7. Risks across the build

| Risk | Effect | What reduces it |
| --- | --- | --- |
| The sample workbook and the cause list are missing (B14, N15) | Analysis (5.3) and the fixtures stay generic | Ask for the sample workbook before 5.2 |
| The AI provider and budget (P85) are not set | 5.4 cannot run its golden set | Settle with the pilot's terms before 5.4 |
| Keycloak's single realm and company sign-in (B25) | 4.3 and J5 rework | The consultation answers it first |
| No real phones for the radio trial | 7.4 and 7.6 slip | Order two test phones before Phase 7 |
| Mail delivery in self-hosted and air-gapped installs | M10 cannot reach admins | A local relay, decided in 8.4 |
