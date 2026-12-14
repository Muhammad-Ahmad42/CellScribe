# Release backlog: the server-side items that need nothing from the user

Written on 14 Dec 2026, after the user's "next" once finish-fast was complete. 7.5, 7.6 and 8.4 wait for phones, an Expo account and a host, so this wave closes the backlog items that are tagged 5.R or "before release" and need no new package, account or decision from the user. Finish-fast's rules still apply (`briefs/finish-fast.md` §"Rules for this run"): parallel parts, each gated by its own typecheck, lint and tests; no review run; a five-line report, a PROGRESS update and a local commit at the end; never a push, a deletion or a `.env` read.

## Parts (all start at once)

| Part | Items | Builder | Owns |
| --- | --- | --- | --- |
| RA · sending safety | B178, B179, B168 | `backend-builder` (Sonnet) | `modules/delivery/outside/`, `modules/delivery/sending/`, `modules/delivery/packs/cover.py`, the outbound repository, `modules/agent/reply_jobs.py`, `modules/agent/reply_edit.py`, their tests, `tests/integration/test_delivery_flow.py` and its fake mail server |
| RB · SSO kept in the database | B169 | `backend-builder` (Sonnet) | `modules/admin/platform/sso/`, migration `p59_13_org_sso`, their tests |
| RC · module rule and change progress | B174, B172 | `backend-builder` (Sonnet) | `modules/field/web/` (reads), `modules/analysis/` (issue state writes), `modules/changes/`, new functions in `modules/workflow/service.py` and the `net` owner's `service.py`, their tests |
| RD · knowledge citations | B171 | `backend-builder` (Sonnet) | `modules/knowledge/`, its tests |
| RE · administration leftovers | B165's open part | `backend-builder` (Sonnet) | `modules/admin/` except `platform/sso/` and `platform/crypt.py`; widened after its first pass to migration `p59_14_support_grant_extend` (the grant extension lives in a definer), `integrations/keycloak/jobs.py` and `modules/delivery/branding/`; their tests |
| RF · J10's company domains | B166's open part | `frontend-builder` (Sonnet) | `apps/web/src/features/email-agent/`, `screens/J10-email-agent-settings.md` |

## Decisions built as recommended (proposed)

1. **B178, at most once.** A send step claims a row only from `queued`, with a conditional update to `sending` in the same transaction. A temporary SMTP failure puts the row back to `queued` before the retry. A row already `sending` when a step starts (the worker stopped mid-send) is never sent again: it ends `failed` with the code `interrupted`, audited, and a person decides. Replies follow the same rule.
2. **B179.** Links outside the allow-list are removed from cover-note edits and reply edits, including an edit made only of links, by the same function that already cleans the rest of the text.
3. **B169.** One row per organisation; the client secret is stored only encrypted with `CELLSCRIBE_SECRETS_KEY` (`admin/platform/crypt.py`) and never returned. The in-memory store goes.
4. **B172.** "Published view" means the owner module's published read surface (as `normalisation/cells_published.py`), not a SQL view, unless one is needed; then it is `p59_15_*` after `p59_14_support_grant_extend`.
5. **RF.** J10's Agent tab gains a "Company domains" list (at most 20 lower-case host names), saved with the other agent settings. Its copy is proposed in the spec.

## Not in this wave

B161's adapters and golden set, B162's cause model, B163's and B164's remaining mail kinds, B173 (with J9), B181 (D2 is in the other session's folder), B170 and B175 (wait for providers), B176 (needs a package).
