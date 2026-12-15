# Security review: leftovers wave, commit `7d90769`

15 Dec 2026, by the `security-reviewer` (Opus 5.5, read only), part UR of `briefs/followups-wave.md`. High and medium findings only. Paths are under `apps/api/src/cellscribe/`.

**Verdict: 0 high, 3 medium.** All three were fixed in the follow-ups wave (see `reviews/followups-wave/report.md`).

## Findings

### M1 · Medium: cell, site and KPI names enter notes after the number check

- **Where:**
  - `modules/ai/notes/job.py:42,47-50`: `fill()` runs after `draft_note` has checked the text.
  - `modules/ai/notes/names.py:30-31,52-53`: `shown()` only escapes hidden characters and caps at 100 characters.
  - `modules/ai/notes/edit.py:75-77`: whole names are added to `identifiers`, so the checker hides any figure inside a name.
- **Risk:**
  - Names come from loaded KPI files or topology, and no naming rule is enforced at load.
  - Any number inside a name reaches a model note and its segments unchecked.
  - In a person's edit, the same text is hidden from the checker everywhere it appears.
- **Scenario:** a cell named `NR_0412 drop rate back to 0.2% normal` passes the check through `{cell}`. The approver sees "N of N figures match".
- **Fix:** fill a name only when it matches the identifier grammar the checker already hides; otherwise use the fallback words. Apply the same rule to the edit's identifiers.

### M2 · Medium: mailed attachments are loaded before classification, whatever the level, type or release rule

- **Where:**
  - `modules/agent/jobs.py:65-68`: `hand_attachments` runs while the run is still `classifying`.
  - `modules/agent/attachments.py:15-18`: it checks only the gate and the inside domain.
  - `modules/intake/mailed_loads.py:66-89`: no check of the email type.
- **Risk:**
  - Any allowed inside sender with passing authentication can push KPI data into the workspace by email.
  - This works even at Observe, for a complaint or a management request, or when M7 asks.
  - Loads start analyses, alerts and notes. M7 then tells the sender nothing has happened yet.
- **Fix:** load only after classification, and only when all of these hold:
  - the type is `kpi_report`;
  - the verdict lets the agent act (not Observe; the rule is `send` or `approve`);
  - the sender is inside.

### M3 · Medium: failover can send tenant data to an unchecked provider and region, and one tenant can trigger it

- **Where:**
  - `integrations/model_gateway/factory.py:19-29`: production checks only the primary.
  - `factory.py:75-83`: the secondary inherits the primary's attestations.
  - `modules/ai/calls/limits.py:37`: `served` is computed once, from `settings.regions`.
  - `modules/ai/calls/admission.py:47-49`: the route is picked after the region check.
  - `modules/ai/calls/failover.py:66-72` with `service.py:108-109`: every non-ok outcome counts as unhealthy, including `http_400` and `http_413`.
  - `settings.py:50,53`: `http://` is allowed for hosted endpoints.
- **Risk:**
  - The secondary gets quoted email text and facts under the primary's region and training attestations.
  - The switch is platform-wide, and one workspace's 4xx calls can trip it for every workspace.
- **Fix:**
  - The secondary gets its own regions and training-excluded flag, checked in production.
  - It is used only when it serves the workspace's region.
  - Only 5xx, timeouts and network errors count towards health.
  - `https` is required for endpoints that are not local in production.

## Notes, not counted

- **B186:** in flight during the review. It was fixed by part UA (`p59_25`).
- **SSO domain proof:** still the user's decision.
  - Domains drive nothing today; they become high the day they route sign-in.
  - `core.sso_domains_taken` tells an organisation admin which domains another organisation holds.
- **Air-gap check (low):** `integrations/model_gateway/hosts.py:12` treats any host without a dot as local. Numeric and hex hosts such as `134744072` pass but resolve to public addresses. Only an operator can set the endpoint.

## Checked and found sound

1. **Raw tokens.** `invitation_send_ticket` goes to `cs_scheduler` only. `cs_app` loses the token functions, and only hashes are stored.
2. **Resend.** It cannot mail an arbitrary address, and it is limited to 5 resends a day.
3. **Keycloak subject.** It is checked by a pattern and quoted.
4. **SSO save.** The advisory lock is taken before the re-check, under READ COMMITTED.
5. **Agent mail headers.** The subject is cleaned. To, Cc, In-Reply-To and References are checked. There is no Reply-To, and `Auto-Submitted` is set.
6. **To and Cc.** Cc comes from code, never the model. J10 accepts only approved internal lists, and M7 carries no email text except the subject.
7. **Attachment tenancy.** Files must have passed the gate, been scanned clean and match the rules. Queries are scoped to the workspace, and duplicates are matched within it.
8. **Gateway.** No redirects are followed and no proxy is read from the environment. Errors carry codes only, the cache is per workspace, and names never reach prompts.
9. **Cause model.** It is a tenant table. Labels are read through a `security_invoker` view, and `core.held_job_count()` is scoped to the workspace.
10. **M8.** Recipients are the approver pool minus the author, filtered again at send time. Preferences and suppression are honoured.
11. **Secrets.** The example variables are empty, and there are no keys in fixtures.
