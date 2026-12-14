# Decisions from the end of Phase 3

Continues [02c](02c-decisions-step-1c-emails.md), which is full.

## 22. Batch 3.9 · V2 screens behind flags

Raised while D13 and D14 were built. Each screen's open questions follow the spec's recommendation (`reviews/3.9/brief.md`); the contract's choices are in `reviews/3.9/contract.md`.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P270 | **Where D13 and D14 sit.** A new rail item "Energy savings" under the flag; both screens mark it as current | (a) Keep.<br>(b) No rail item; a link from Home | (a), 8 Dec 2026 |
| P271 | **After approve or reject on D14.** The spec says both "return" and "show the result" | (a) Stay and show the result, as built.<br>(b) Return to Approvals or Energy savings | (a), 8 Dec 2026 |
| P272 | **D13's long lists** | (a) Load every page, up to 2,000, as built.<br>(b) Add "Show more" | (a), 8 Dec 2026 |
| P273 | **A candidate after its proposal is decided.** No source says | (a) It is linked to a proposal only while one waits.<br>(b) Keep showing the last decision | (a), 8 Dec 2026 |
| P274 | **Reject reasons for a change draft:** "A figure is wrong", "Not enough evidence", "Other" with a note | (a) Keep.<br>(b) Give your own list | (a), 8 Dec 2026 |
| P275 | **The copy the builders wrote** where the specs give none | (a) Keep; the copy check passes.<br>(b) Go through it first | (a), 8 Dec 2026 |

## 23. Batch 4.1 · API skeleton and local services

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P276 | **Checks for the API on every push** (CI). It needs one new GitHub Action, `astral-sh/setup-uv` | (a) Add it, pinned to a commit, in 4.2.<br>(b) Later | (a), 8 Dec 2026 |
| P277 | **Where Keycloak keeps its data** | (a) Its own database and user in PostgreSQL, from 4.3.<br>(b) Its built-in development store | (a), 8 Dec 2026 |
| P278 | **How the proxy reaches the web app on Linux** | (a) The proxy shares the machine's network; web app and proxy listen on 127.0.0.1 only, the web app on port 3100.<br>(b) The web app listens on Docker's bridge address | (a), 8 Dec 2026; built in 4.1 |
| P279 | **Two things the API contract does not list:** the health path and the "something went wrong" error type | (a) Keep the health path outside; add the error type to the contract in 4.2.<br>(b) Add both | (a), 8 Dec 2026 |

## 24. Batch 4.2 · database foundation

All accepted as recommended with "go" on 10 Dec 2026 (`reviews/4.2/report.md`, ADR 0028).

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P280 | **Deactivating a workspace's last admin** | (a) Refuse with `CS409 last-workspace-admin`.<br>(b) End the membership and leave the workspace with no admin | (a), 10 Dec 2026 |
| P281 | **Who issues the first organisation admin's token** | (a) A platform function for `cs_scheduler`, built with the `send` job in 4.4 (B103).<br>(b) Provisioning hands the token to the operator | (a), 10 Dec 2026 |
| P282 | **`set_support_user` when nothing changes** | (a) Return false and write no event (CS404 for an unknown user, B107).<br>(b) Return true for any existing user | (a), 10 Dec 2026 |
| P283 | **How audited writes are guaranteed** | (a) Services write their own events with the actor bound to the session, plus row triggers on 17 configuration tables.<br>(b) Triggers on every table | (a), 10 Dec 2026 |
| P284 | **Audit hash form** | (a) Version 1: PostgreSQL's `jsonb` text of an array that starts with the version and the chain kind.<br>(b) The source's `concat_ws('\|')` text | (a), 10 Dec 2026 |
| P285 | **Partitioning `audit.event`** | (a) None until 50 million rows.<br>(b) Yearly partitions now | (a), 10 Dec 2026 |
| P286 | **Deleting the newest rows of a chain** | (a) A daily digest outside the database and the verify job's last position, a release requirement (B104).<br>(b) Nothing more | (a), 10 Dec 2026 |
| P287 | **`core.workspace_zone`** | (a) Build it in 4.3 next to workspace settings.<br>(b) A small follow-up now | (a), 10 Dec 2026 |
| P288 | **Parts 1 to 2b as listed in ADR 0028:** built-in `uuidv7()` in definer functions; both region columns on `core.workspace`; `core.job` with forced row-level security and no `cs_app` access; PUBLIC `CONNECT` and `TEMP` revoked in 8.1; partition ranges and the drop at the longest retention; `kpi.group_day` not partitioned; six tables 04 §6 names; note edits as `ai.note` plus `ai.note_version`; two platform functions left for 4.4 (B99) | (a) Accept all as built.<br>(b) Reopen any one | (a), 10 Dec 2026 |

## 25. E3 upload shot

Asked for by the user on 14 Dec 2026 ("files ... going into the basket like a ball", with a Lottie success animation); built from `briefs/e3-upload-shot.md`, ADR 0039.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P289 | **When an upload starts** | (a) On drop or choose, in order, with no second click; waiting files keep "Remove"; the footer's primary stays for files not sent.<br>(b) After "Upload {count} files", as E3 §7 had it | (a), the user's request of 14 Dec 2026: the release is the shot |
| P290 | **The court on E3** | (a) E3's Dropzone becomes a court: an aim arc, one ball per file whose flight is its bytes sent, an ending per outcome, a Lottie burst on received, the counter "Uploaded {count}"; off under reduced motion.<br>(b) The plain Dropzone (ADR 0026's calm look) | (a), the user's request of 14 Dec 2026; it overrides ADR 0026 for E3's Dropzone only |
