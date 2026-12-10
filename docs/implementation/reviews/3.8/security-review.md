# Batch 3.8 · security review: V1 screens behind flags

Reviewed on 3 Dec 2026 by the security reviewer, on mock data. It covers eight points in `apps/web/src` and `packages/contracts/openapi` (Parts A to C of `reviews/3.8/contract.md`): shown-once secrets, the fresh two-step check, uploads, Ask CellScribe, payment, the map, paths and permissions, and flags. The reviewer has no write tool, so the lead saved this text unchanged. The result: 0 failures, 6 warnings, 5 notes. The rule checks pass: 7914 files, 0 problems.

| ID | Severity | File and line | What is wrong | Fix |
| --- | --- | --- | --- | --- |
| S1 | warning | `apps/web/src/features/admin/hooks/use-api-key-writes.ts:54-57` | A replayed J15 create returns `secret: null`. The web then shows the normal "Key {name} created" toast with no dialog and no instruction. This happens when a create times out and is retried with the same key. The result is an active key, possibly valid for 365 days, whose value nobody has, and the admin is not told. Contract Part C, Proposed 5 says the web then tells the person to revoke the key. J16 handles the same case (`code.replayed`), but J15 has no such message. | When `made.ok` and `!made.secret`, show an alert such as "That key was already shown once. Revoke it and create another.", with a Revoke action, instead of the success toast. Add a test. |
| S2 | warning | `features/admin/store/sso-store.ts:52, 72`; `features/admin/store/integrations-store.ts:61`; `lib/store/write.ts:26, 40`; `lib/store/resource-writer.ts:77-86` | The J5 client secret and the J15 integration secret are passed as `body` to the store's `write`. `requestKey` turns the body into a JSON string and uses it as a Map key. The `pending` map holds it while the request runs, and `createIntentKeys` keeps it after a 5XX or 429. The store stays in the read registry for the whole session. A typed secret therefore stays in the store's memory for the life of the tab after a failed save or test, readable by any injected script or a heap snapshot. That breaks "never in a store". The mocks also keep `JSON.stringify(body)`, secret included (`sso-mock-state.ts:67, 127`, `integrations-mock-state.ts:91`), although their closing comment says "no secret kept". | Pass a fingerprint without the secret, for example the body with `client_secret`/`secret` replaced by a SHA-256 digest (`crypto.subtle`) or a per-press counter. Add a test that the writer holds no secret. Change the mocks the same way. Contract: add to the `IdempotencyKey` description that the API stores a hash of the request, never the body, for writes with `writeOnly` fields (Phase 4). |
| S3 | warning | `paths/integrations.yaml:64, 106`; `paths/api-keys.yaml:48, 96` | This answers the fresh-check question (the user decides; not settled here). ADR 0010's Values row lists "mailbox credentials" and "support grants", but not J15. Creating a key mints a bearer credential for the API and MCP server, with scopes such as `tickets:write`, that can last up to 365 days and outlives the session. Connecting an integration sets an outbound address that receives workspace data. With a stolen or unattended workspace admin session, either one creates lasting outside access without a second factor. The contract answers `MfaRequired` only on J5's PUT. | Recommended: (b) add the 10-minute `MfaRequired` to `createApiKey` and `connectIntegration`, with `FreshCheckBanner` in J15. They are the nearest match to "mailbox credentials" and "support grants". **J16 issuing a code: no.** The code is single-use, lasts 24 h, and only works for a named field engineer, who must also sign in with their own account (`fieldSignIn`, `device-code-other-person`). **J16 revoking: no.** It removes access, and the typed-name confirmation is enough. **J19 installing a licence: no** by the rule, since the file is signed and the organisation is checked (see S9). **J18 changing the plan: no** by the rule; the card is handled on the provider's page. Record the answer in an ADR. |
| S4 | warning | `paths/organisation-sso-test.yaml:7-9`; `schemas/sso-settings-update.yaml:17, 85`; `schemas/integration-create.yaml:17-22`; `paths/integration-test.yaml:8-10` | The J5 test and the J15 test make the API call an address the admin types: `provider_url` accepts any URI, and `address` is any text. The API then returns "the provider's message" in `SsoTest.reason` or `last_failure`. An admin session could point these at `http://169.254.169.254/…` or an internal service and read part of the answer, which is server-side request forgery (SSRF). | In the contract descriptions, state: https only; refuse private, loopback, link-local and metadata addresses after DNS resolution and on every redirect; return `reason` as a short mapped text with a `maxLength`, never the raw upstream body. Add API tests in Phase 4. |
| S5 | warning | `features/knowledge/lib/knowledge-view.ts:52`; `features/knowledge/components/knowledge-citations.tsx:61`; `features/ask/components/answer-citations.tsx:27-46` | Document text and names render as plain React text, which is safe from markup, but they skip `displayName`. This affects D12's `passage` and `excerpt`, and D11's citation labels (`cell_name`, `kpi_name`, cell `name`, document `title`). D12 itself does pass its titles through `displayName`. Hidden direction marks in an uploaded document or a title can reorder what is shown, for example making a title read as something else. | Run these values through `displayName`, or a shared plain-text helper, before they render. |
| S6 | warning | `features/field/components/visits-points-section.tsx:58` | K13's "Not enough data" action sends you to J9 (`settings.sites`, flag `sites_and_cells`) with no flag or capability check. With `field` on and `sites_and_cells` off, the button leads to Page not found. That breaks "nothing in a flag-off build links to it". | Gate it with `useAccess({ capability: "cells.read", flag: "sites_and_cells" })` and leave out `actionLabel`/`onAction` when the gate is false. |
| S7 | note | `features/admin/lib/plans-leave.ts:1-6` | `leaveForProvider` follows `http:` as well as `https:`. The address comes from the API, so this is defence in depth only. | Parse with `new URL()` and require `protocol === "https:"`. Optionally check the host against a configured list of payment providers. |
| S8 | note | `features/admin/hooks/use-plans-return.ts:19-24` | `?payment=updated` changes nothing by itself: it only shows a toast and triggers a read. But a crafted link can make the page say "Card updated" when nothing changed. | Show the toast only when the refreshed `payment_method` differs from the one held before, or use neutral wording. |
| S9 | note | `paths/organisation-licence.yaml:61-65, 103` | J19 checks the signature and the organisation, but not that the file is newer than the licence in force. Anyone with `licence.manage` could reinstall an older, validly signed licence with lower limits or an earlier expiry, pushing the organisation into grace or read-only. | Refuse a licence issued before the one in force (for example `/problems/licence-older`), or require a confirmation. Add this to the J19 open questions. |
| S10 | note | `features/admin/components/connect-fields.tsx:62-63` | Whether J15's secret field is masked depends only on `kind_options[].fields[].secret` from the API, and the field uses `autoComplete="off"`. | Also mask when `each.key === "secret"`, and use `autoComplete="new-password"` as J5 does. |
| S11 | note | `paths/field-session-export.yaml:8-10`; `paths/knowledge-documents.yaml:58-60` | Two gaps in contract wording. (1) The K14 export does not restate the own-session rule, which track and samples carry ("with K14's read's rules"). (2) D12 says files are scanned and then split, but nothing says they are parsed as text only. It also doesn't say that passages reach D11's model only as quoted data. | (1) Add "with K14's read's rules; 403 for a field engineer's session not assigned to them". (2) Add "parsed as text only: no macros, embedded objects or remote fetches; passages reach models only as quoted data". |

## Checks that passed

- **J15 key value.** It is held only in `IntegrationsKeys` component state (`integrations-keys.tsx:30`). It is passed on through a local variable and never written to the store (`api-keys-store.ts:71-84`). It is never in a draft, the address, a log or browser storage. The create body carries no secret.
  - The dialog clears the value on Escape, the close button and "I've copied it"; clicking outside does not close it (`keepOnOutside`).
  - The announcement does not include the value.
- **J16 code.** It sits only in `useIssue` state (`use-devices-writes.ts:46`) and is never stored (`devices-actions.ts:48-69`).
  - Every way of closing goes through `closeCode`.
  - A replay shows `code.replayed`.
  - The code sits in a read-only field, never in a title, label or announcement.
- **J5 secret.**
  - It is typed in a password field with `new-password`, kept out of the draft (`sso-form-schema.ts:64-88`), and sent only when typed.
  - After saving, the page shows "Secret saved" with Replace.
  - Zod drops unknown keys from reads.
  - A test checks that the secret is not in the page after a save.
- **Contract for secrets.**
  - `writeOnly` is set on all four secret fields, and reads give only `secret_set`.
  - Both 201 answers send `Cache-Control: no-store`.
  - A replay answers `secret`/`code` null.
  - The audit events record no value, and no read returns one.
  - The J15 and J16 mocks answer a replay with null.
- **Fresh two-step check on J5.** `saveSsoSettings` answers `MfaRequired` with a 10-minute window (`organisation-sso.yaml:72-74, 126`). The page uses the shared `FreshCheckBanner` (`sso-banners.tsx:32`) through `needsFreshCheck`. "Verify again" keeps the draft, which holds no secret.
- **Uploads.**
  - The browser's checks are advisory (`licence-file.ts`, `knowledge-files.ts`, `sites-file-checks.ts`).
  - The contract has 413 and 415 for J9 (`topology-imports.yaml:93-94`), D12 (`knowledge-documents.yaml:97-98`) and J19 (`organisation-licence.yaml:101-103`), and J19 has its three 422 types.
  - File names go through `displayName`, no file content is parsed in the browser, and there is no `dangerouslySetInnerHTML` in any feature.
- **D11 Ask CellScribe.**
  - Text segments render as plain text.
  - Figures come only from `facts[]`, and a `fact_id` with no matching fact renders nothing (`answer-text.tsx:21-24`). In the contract, the segment is a `oneOf` with `additionalProperties: false`.
  - Add to note sends If-Match and an Idempotency-Key (`notes-service.http.ts:10-13`).
  - Citations link only to our own routes through `hrefFor`, each behind its access check.
  - The question goes as a JSON body.
- **J18 payment.** There is no card field anywhere. `?payment=` only triggers a toast and a read, and the API fixes the return address.
- **Map.**
  - MapLibre's worker is served from our own origin (`use-map-instance.ts:11-17`).
  - `content-security-policy.ts` is unchanged since 3.7: `worker-src 'self'`, `connect-src 'self'`, and no `blob:` added for workers or scripts.
  - The tile style is the constant `/tiles/style.json`, and K14 uses the local style.
  - Map markers set text through `textContent` and `setAttribute` only.
- **Paths.** `pathSegment` wraps every ID segment in the 33 new `.http` services; numeric IDs are turned into strings first.
- **Permissions.**
  - Actions come from `allowed_actions` and `withheld_actions`.
  - Role-name literals appear only in mocks and tests; J16's role filter comes from the contract's enum.
  - K14 answers 403 for another person's session in both the contract and the mock (track and samples too), and K13's own-visits rule lives in the API.
  - J16's revoke needs the owner's name typed (`devices-revoke-dialog.tsx:26-31`).
- **Flags.**
  - Every V1 route carries its flag in `config/nav` and goes through `RouteGate`. `routeAccess` answers "missing", so a route with its flag off shows Page not found.
  - Links between features are gated: D1's Network health card and Top issues link, D4's Ask and Open cell, G1's packs, J7 to J9, D5 to D10, D10's field card, K13 and K14 to D10, H2 to D2, D5 to J9, and D6's site banner.
- **Rule checks.** 7914 files checked, 0 problems.

## Verdict

0 open failures. Six warnings to fix or decide:
- S3 needs the user's decision on the fresh-check scope.
- S1, S2, S5 and S6 are small web fixes.
- S4 is contract wording for the API's outbound calls.
