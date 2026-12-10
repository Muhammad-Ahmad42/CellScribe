# Batch 3.6 · security review: roles, support grants, uploads

Reviewed on 27 Nov 2026 by the security reviewer, on mock data. It covers I1, I2, J1, J3, J4, J7, J10, J20 and J21 in `apps/web/src` and `packages/contracts/openapi`. The reviewer has no write tool, so the lead saved its text here unchanged. The result: 1 failure, 4 warnings, 3 notes.

| ID | Severity | File and line | What is wrong | Fix |
| --- | --- | --- | --- | --- |
| S1 | failure | `packages/contracts/openapi/paths/membership.yaml:13-27`, `memberships.yaml:41-66`, `organisation-workspace-admins.yaml:13-69` | ADR 0010 (Values, line 60) requires fresh MFA within 10 minutes for role changes. `changeMembershipRole`, `addMembership` and `assignWorkspaceAdmin` have no `mfa-required` answer, and I1 and I2 have no fresh-check state. A stolen or unattended organisation admin session can grant Workspace admin or Manager (who approves external replies) with no second factor. The I1 and I2 specs say nothing about it, which conflicts with the ADR. | Add the `mfa-required` 403 to those operations, and to `endMembership` if removing access counts as a role change. Reuse J21's "Confirm it's you first." banner in I1 and I2. Or have the user record an exemption in an ADR. |
| S2 | warning | `paths/support-grants.yaml:60-61, 105` | `/problems/mfa-required` exists only in prose, as a "proposed type". The 403 points at the generic `Forbidden`, so the generated types and the API tests don't carry it. | Add an `MfaRequired` response object (type, status 403, detail) to `responses-settings.yaml` or `responses.yaml`, and reference it from every operation that needs a fresh check. |
| S3 | warning | `paths/support-grant-extend.yaml:6-10` | Extend has no fresh MFA check. ADR 0010 asks for one for support grants (5 minutes), and P32 allows renewal. As written, a stale session can renew support access by 7 days each time, with no end. | Require the same 5-minute check on extend and answer `mfa-required`, with `support-extend-form` showing the banner. Or record that extend is exempt. |
| S4 | warning | `apps/web/src/features/admin/schemas/branding-schema.ts:37`; `packages/contracts/openapi/schemas/branding.yaml:18`; `apps/web/src/features/reports/schemas/report-schema.ts:110` | The logo URL isn't held to our own path. The web's Zod accepts any non-empty string. The contract's `^/` and the reports regex `/^\//` both accept `//evil.example/x.png`, which points off-site. The CSP (`lib/security/content-security-policy.ts:21`, `img-src 'self' blob: data:`) blocks the load today, so this is defence in depth. | Contract pattern `^/v1/workspaces/[^/]+/branding/logo(\?version=[0-9]+)?$`, or at least `^/(?![/\\])`. In the web, check the URL against the same pattern and treat a miss as a contract defect. |
| S5 | warning | `paths/organisation-user-deactivate.yaml:19, 44-49` | The API is said to refuse your own account and an organisation admin, but no status or problem type is named; only the withheld codes `own_account` and `organisation_admin` exist. A direct request has no defined answer. The last workspace admin is covered: 409 `/problems/last-workspace-admin` on change role and end. | Add response objects (409 or 403) with the types `/problems/own-account` and `/problems/organisation-admin`, and reference them from deactivate. |
| S6 | note | `apps/web/src/features/admin/hooks/use-grant-form.ts:38-41` | "Verify again" goes to the plain A1 sign-in. `returnTo` is safe: it is `usePathname()`, and A1 runs `safeReturnTo`. But A1 has no step-up mode. Once the web tier exists, a live Keycloak session could return without a new two-step check, sending the person back without a fresh check, in a loop. | Give the web tier a step-up sign-in (OIDC `max_age=0` or `prompt=login`, with the MFA `acr_values`), and point "Verify again" at it. Backlog. |
| S7 | note | `apps/web/src/features/account/lib/password-href.ts:4-9` | `kc_action` and `return_to` travel as query values to `/auth/change-password`, a route not built yet. Page input can't change them today (`PROFILE_PATH` is a constant, `use-password-change.ts:10`). But a route that trusts the query could start another Keycloak action or redirect off-site from a crafted link. | In the route, fix `kc_action=UPDATE_PASSWORD` on the server and run `return_to` through `safeReturnTo`, or ignore both and always return to `/account/profile`. Backlog. |
| S8 | note | `apps/web/src/features/workspaces/services/memberships-service.http.ts:63` | With no version, the role change sends `If-Match: ""`. The API's 428 makes this safe, but it differs from the other writes. | Use `writeHeaders(options)` and leave the header out when there is no version. |

## Checks that passed

- `pathSegment` is used on every ID segment in the `.http` services for memberships, organisation workspaces, users, roles, support grants, branding, the site list and the sender allowlist. Verbs in paths are typed unions. The I2 workspace filter is a query value, and an unknown one gets 422.
- The web adds no permission logic. Buttons follow the API's `allowed_actions` and `withheld_actions` reasons (`row-actions.tsx`, `person-actions.tsx`, `support-grant-row.tsx`, `workspace-row-view.ts`). `useCan` only hides links. J4 is read-only, and its eight roles match `ROLE_KEYS`.
- Writes carry their guards. Idempotency-Key: add, end, assign admin, deactivate, reactivate, resend, withdraw, grant and the site upload. If-Match: role change, extend, end grant and branding.
- The fresh check belongs to the API. The web reacts only to `error.type === "/problems/mfa-required"` (`support-grants-write-flow.ts:42`) and holds no `auth_time` logic.
- Grant terms are bounded in the contract, not only in the form: `GrantDuration` is `[24, 72, 168]`, the reason is 10 to 500 characters, and `additionalProperties: false`.
- Names, reasons, notes and patterns render as React text (`displayName`, `bdi`). There is no `dangerouslySetInnerHTML` in scope.
- J20: the `blob:` URL is revoked on replace, refusal, clear and unmount (`use-logo-choice.ts:24-60`). SVG is not accepted: the contract allows PNG and JPEG only, `LOGO_ACCEPT` comes from the contract, and the API re-encodes to PNG and serves only that.
- J7: the browser's checks are advisory (`data-sources-file-checks.ts`), and the contract has 413 and 415 (`topology-imports.yaml:93-94`). Files are scanned before parsing.
- J10: removing a sender shows Undo in its toast, which adds the same pattern and note back (`use-sender-list.ts:33-53`).
- Session: the only Axios instance uses same-origin `/api` with cookies. Drafts sit in session storage, keyed by user and scope.
- Rule checks: 5977 files checked, 3 problems, all in J12 to J14 files still being built (`use-library-action-submit.ts`, `audit-store.ts`, `schedules-errors.ts`). The reviewed scope passes.

## Verdict

1 open failure (S1). The I1 and I2 specs say nothing on the fresh check that ADR 0010 requires for role changes.

## The lead's decision (27 Nov 2026)

- **S1, S3:** ADR 0010 is accepted, and it ranks above the specs (CLAUDE.md, source order), so these fixes apply an approved rule rather than settling a new question. Fixed: the `mfa-required` answer on add, change role, end access and assign admin (10 minutes) and on extend (5 minutes), with the banner in I1, I2 and J21's extend form.
- **S2, S4, S5, S8:** fixed.
- **S6, S7:** to the backlog, for the web tier's session routes in Phase 4.
