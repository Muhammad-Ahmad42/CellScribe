# Batch 4.2 · security review · 9 Dec 2026

By the `security-reviewer` (Opus 5.5), read-only, with its own throwaway database built from the repository harness (pinned image, bootstrap, every migration). Probe scripts: `/tmp/claude-1000/s/484919492557/scratchpad/review42/p1.py` to `p9.py`.

**First verdict, 9 Dec 2026: fail, 14 open findings (0 critical, 2 high, 6 medium, 6 low). After the fixes the second review (10 Dec 2026) closes all in scope; see "Fix record".** No way was found to reach `cs_owner`, `cs_definer` or a superuser. With another workspace set, no row of the first one could be read or written by direct SQL. The audit chain did not fork under concurrency. B92 is met.

Threat model: `cs_app` can call `set_config('app.workspace_id', …)` in the middle of a transaction. That is the 07 §4 design, so the database guards against query bugs, not against a hostile `cs_app`. It depends on `core/tenancy.py` being the only code that sets the context and on there being no SQL injection. The same holds for `cs_support` and `app.user_id`.

| # | Level | Finding | Outcome |
| --- | --- | --- | --- |
| H1 | High | Deactivation changes nothing: a deactivated organisation admin keeps every power and can reactivate itself; an admin can be deactivated although J3-Q2 forbids it | **Fixed**, closed in the second review |
| H2 | High | An organisation admin can pull any user from another organisation into a workspace by UUID, read that person's email and block the other organisation's offboarding | **Fixed**, closed in the second review |
| M1 | Medium | `cs_app` writes invitations directly: no audit, forged inviter and expiry, reusable invitation, stored token hash works as the credential | **Fixed**, closed in the second review |
| M2 | Medium | Any login can block any tenant's audited writes by taking the advisory lock | **Fixed**, closed in the second review |
| M3 | Medium | `core.inviter_name` crosses tenants with no scope check | **Fixed**, closed in the second review |
| M4 | Medium | `core.set_support_user` writes no audit event | **Fixed**, closed in the second review |
| M5 | Medium | The audit `actor` is any text: events can be forged and names looked up | **Fixed**, closed in the second review |
| M6 | Medium | A routine downgrade destroys the audit chains; ADR 0028 overstates what is enforced against the owner | **Fixed** (guard and ADR text), closed in the second review; the anchor is B104, batch 4.4 |
| L1 | Low | Hash encoding carries no version or chain kind; `at` is stamped before the lock | **Fixed**, closed in the second review |
| L2 | Low | Existence oracles: the global `net.cell.id`, the `user_id_for_subject` detail | **Fixed**, closed in the second review |
| L3 | Low | A session-level `SET app.…` leaks across pooled transactions | Test extended; the pool reset is B100, batch 4.3 |
| L4 | Low | The bootstrap sends plaintext passwords in `ALTER ROLE` | **Fixed**, closed in the second review |
| L5 | Low | No runtime check for B92; shared credential names in one environment | B100 and B101 |
| L6 | Low | `accept_invitation` trusts `email_verified` from any issuer | B102, batch 4.3 |

## Verdicts on the builders' proposals

- Hash encoding: accept the JSON array, with a version and the chain kind as its first elements and `at` stamped after the lock.
- How audited writes are guaranteed: accept, only with the actor bound to the session (M5) and row triggers or definer-only writes on the security and configuration tables (sender allowlist, file rules, agent settings, release rules, recipient lists, branding, approvals).
- `audit.event` partitioning: accept, none until 50 million rows.
- Tail truncation: accept, and treat the external anchor as the only defence against the owner, so it is required in 4.4.
- Invitation writes by `cs_app`: reject (M1).
- Built-in `uuidv7()` in the database: fine. PUBLIC `CONNECT` and `TEMP` revoked in 8.1: fine.

## What did not break

Role and session tricks (`SET ROLE`, `SET SESSION AUTHORIZATION`, `session_replication_role`, `row_security=off`, `pg_temp` shadowing); `search_path` on every definer; no PUBLIC EXECUTE; partitions closed; no views; `COPY`, prepared statements and `RESET`; composite foreign-key probes; support grants (8-day grant, non-support grantee, non-admin caller, forged grant id); the `cs_support`, `cs_scheduler` and `cs_operator` scopes; job tokens; UPDATE, DELETE and TRUNCATE on the chains; concurrent writers; a sabotaged migration rolling back whole; the pins, the lock file hashes, the CI action pin and the empty `env.example`.

## Fix record

The `backend-builder` (Opus 5.5) fixed H1, H2, M1 to M6, L1, L2, L3 (the test only), L4 and the row audit of 17 configuration tables, in migrations `p3_14` to `p3_23` (the downgrade guards of `p3_02` and `p3_03` were edited in place). ADR 0028, section "Security review fixes", records each change.

**Second review, 10 Dec 2026 (the `security-reviewer`, Opus 5.5, its own container, its own probes): all 11 findings in scope closed. Open: 0 critical, 0 high, 0 medium, 3 low.**

| # | Status | Shown by |
| --- | --- | --- |
| H1 | Closed | An admin or a last workspace admin cannot be deactivated; memberships end and are audited on both chains; a marked person loses every read and power, cannot reactivate themselves, be re-added or accept an invitation |
| H2 | Closed | A person of another organisation cannot be added or read (404); that organisation's offboarding still queues the account job |
| M1 | Closed | No direct write or `token_hash` read by `cs_app`; inviter and 7-day expiry fixed by the function; the stored hash is no token; acceptance once only |
| M2 | Closed | Advisory locks held by any login block nothing; no login can read or lock `audit.chain_head` |
| M3 | Closed | `inviter_name` answers nothing outside its workspace |
| M4 | Closed | `support.marked` and `support.unmarked` on the platform chain |
| M5 | Closed | A forged actor or a dangling reference is refused on all three chains |
| M6 | Closed | Downgrades past a chain with rows are refused and roll back whole; ADR wording corrected |
| L1 | Closed | Python rebuilds every hash from the documented form; `at` never goes backwards; a cut tail reports `head` |
| L2 | Closed | `OVERRIDING SYSTEM VALUE` refused; a taken email gives a bare `CS409` |
| L4 | Closed | All five logins hold SCRAM verifiers; no plaintext password in the server log |

New findings, all low, none blocking 4.2:

| # | Finding | Goes to |
| --- | --- | --- |
| N1 | A login that writes one audit event and leaves its transaction open stalls that workspace's audited writes and its organisation's offboarding (row lock held to commit; `FOR UPDATE` against foreign-key locks) | B105, batch 4.3 |
| N2 | Any session can name an arbitrary agent as the actor | B106, the agent-worker batch |
| N3 | Platform admin actions are recorded as `system`, not the operator | B106, batch 4.4 |

Carried as planned: L3's pool reset and L5 (B100, batch 4.3), L5's separate variable namespaces (B101, 8.1), L6 (B102, batch 4.3), the external anchor (B104, batch 4.4).

Verdicts on the builder's three proposals: (1) refuse deactivating a workspace's last admin: accept, with the problem text telling the admin to assign another first (B107); (2) the first organisation admin's token through a platform function for `cs_scheduler` in 4.4, with the conditions in B103: accept, and reject returning the token to the operator; (3) `set_support_user` returns false when nothing changes: accept, with a CS404 for an unknown user (B107).

One thing cannot work until 4.4: `provision_organisation` stores the first admin's invitation with no token hash, so a new organisation gets its first admin only after B103.
