# J5 · Single sign-on

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J5 · Single sign-on [INV · J5] |
| Route | `/org/[organisationId]/single-sign-on`, route group `(app)`, inside the app frame (C1) in the form of organisation pages (P53); the settings menu's "Organisation" group [06b · J5] |
| Release | V1, flag `single_sign_on`, read from the organisation's `flags` in `/v1/me` [06b · J5, Flags; 0009 · C12]. With the flag off the route is Page not found (A9) and the menu entry is hidden [06 §8] |
| Label | confirmed [INV · J5; ARCH · Key decisions 7, Integrations]. The fields, the test and every endpoint are **inferred**: the database design names no endpoint or table for it [04 §9.3] |
| Can see it | `sso.manage` (org): Organisation admin [07b · 4] |
| Can act on it | Test, save: `sso.manage` (org). Nobody else sees the page, so there is no view-only form |

## 2. Reference

Not designed. It follows "Forms and settings · the Inputs and Cards boards" [reference-design]: a stack of Cards of fields, as the pattern for J-pages [board inputs; board cards]. The mapping list follows the Tables board's plain table, with editable cells [board tables]. The page header is plain, as D12 and E7 [patterns · Page header]. Boards: `reference/extracted/boards/inputs.html`, `cards.html`, `tables.html`. Screenshots: `reference/screenshots/cards--midnight.png`, `cards--daylight.png`.

## 3. Purpose, entry points and exits

Let an organisation admin connect the company's directory, so people sign in with their company account, and map directory groups to CellScribe roles [INV · J5; ARCH · Integrations "Client identity provider"].

- Keycloak does the sign-in and federates to the client's directory over OIDC or SAML; users and groups are mapped to roles [ARCH · Key decisions 7, Integrations; 03 §Identity]. Keycloak gives identity and authentication only; roles come from `core.membership`, so a mapping fills memberships, not tokens [0007 · B9]. How a mapping becomes memberships is J5-Q2.
- **Entry points.** The settings menu, Organisation group [06b · J5]; the address typed. A1's company button depends on this page being set up (A1-Q3, backlog B25).
- **Exits.** The settings menu; "Users" (J3) for the people a mapping creates (inferred link, J5-Q6). Nothing else.

## 4. Layout

Inside C1, organisation form (P53): the last workspace's rail with Settings current, and the workspace button naming that workspace [C1 §4.5]. Main as the shell gives it, 1180 wide at most, padding 24 × 28 × 40, regions 20 apart [patterns · shell].

Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`), aligned to the top; below 1024 they stack, the menu's full-width secondary Button "Single sign-on" first.

1. **Settings menu** (`SettingsMenu`, `column` variant from 1024, 240 wide) [C1 §4.4].
2. **Content column**, `grow min-w-0`, a stack, gap 20, taking the rest of main with no narrower cap (864 wide at 1440):
   1. **Page header**, plain: the title and a Mist line; at the end, "Test sign-in" (secondary) and "Save changes" (primary).
   2. **Banner slot**: the test result, the unsaved-changes line.
   3. **Card "Company sign-in"**, padding 18 × 20, gap 14: a Switch "Turn on company sign-in"; a Select "Protocol" (OIDC, SAML); the fields of the protocol (6.1); a read-only line "Redirect address" with a copy IconButton (the address the directory must allow); the **email domains** field (J5-Q1).
   4. **Card "Group mapping"**, padding 18 × 20, gap 14: a Mist line and a table in a card frame (`overflow-hidden`): columns Directory group, Role, and a remove IconButton; below it a secondary small "Add a mapping". At most one row per group (6.2).
   5. **Last test line**, Mist 13/20: the time and the result of the last test.

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1, for approval with this group), `Card`, `Field`, `Input`, `Select`, `Switch`, `Table`, `Button` (primary, secondary, secondary small), `IconButton`, `Banner` (success, warning, critical), `Pill`, `Tooltip`, `Toast`, `Skeleton`, `LoadingState`, `ErrorState`, `ViewOnlyBanner` (not used), `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14].
- No new component. The secret field is an `Input` of type password with a "Replace" button once a secret exists.
- Code home: feature `admin` [06 §2.2]: `components/sso-settings-card.tsx`, `group-mapping-table.tsx`, `sso-test-banner.tsx`, `services/sso-service.ts` (`.mock.ts`, `.http.ts`), `store/sso-store.ts` in the organisation's store registry, `hooks/use-sso-settings.ts`, `schemas/sso-settings.ts`. Copy namespace `admin`.

## 6. Data

### 6.1 Settings

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Enabled | boolean | — | Switch | `GET /v1/organisations/{organisationId}/sso` → `enabled` (**inferred**; the path is a convention, fixed at step 2.5) | `features/admin/mocks/sso.fixtures.ts` · `ssoFixtures.configured` |
| Protocol | enum `oidc`, `saml` | — | "OIDC", "SAML" [ARCH · Integrations] | the same, `protocol` (**inferred**) | `ssoFixtures.configured` (OIDC) |
| Provider address | string, URL | — | OIDC: "Issuer address"; SAML: "Metadata address". Which one is needed is J5-Q3 | the same, `provider_url` (**inferred**) | `ssoFixtures.configured` (`https://login.example.com/realms/ops`) |
| Client ID | string | — | OIDC only | the same, `client_id` (**inferred**) | `ssoFixtures.configured` |
| Client secret | write-only string | — | Never returned. Shows "Secret saved" with "Replace" once set. Sent only when typed | `PUT …/sso` (`client_secret`, **inferred**) | `ssoFixtures.configured` (`secret_set: true`) |
| Redirect address | string, URL | — | Read only; copy button | the same, `redirect_url` (**inferred**) | `ssoFixtures.configured` |
| Email domains | array of strings | — | Chips of "company.com" (**decision**, J5-Q1) | the same, `domains` (**inferred**) | `ssoFixtures.configured` |
| Last test | RFC 3339, UTC; enum `passed`, `failed`; string reason | — | "Last test passed · 20 Nov 2026 · 06:02". The reason is the identity provider's message, plain text | the same, `last_test` (**inferred**) | `ssoFixtures.configured`; `ssoFixtures.lastTestFailed` |

### 6.2 Mappings

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Directory group | string | — | As the directory spells it, kept verbatim; mono; truncated with a tooltip | `…/sso` → `mappings[].group` (**inferred**) | `ssoFixtures.configured` ("CellScribe-Engineers", "CellScribe-Managers") |
| Role | string, display text, and its key | — | The role's name as the API gives it; never compared in the web [0009 · C13] | the same, `mappings[].role`; the choices in `role_options[]` (**inferred**) | `ssoFixtures.configured` |
| Workspace of the role | uuid and name | — | Shown only if a mapping needs one (J5-Q2) | the same, `mappings[].workspace_id` (**inferred**, J5-Q2) | `ssoFixtures.configured` |

Times are in the zone of the last workspace used, named in the Mist line (inferred: an organisation has no zone). Scenarios: default `configured`, empty `notConfigured`, slow, error (503), no permission (403), failed test `lastTestFailed`. Partial, Stale and Not enough data do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Test sign-in | Secondary "Test sign-in" | `POST /v1/organisations/{organisationId}/sso/test` with the form's current values; it changes nothing saved (**inferred**; what it does is J5-Q3) | `sso.manage` (org) | none | Success Banner "Test passed. The directory answered and returned {n} groups." and the last-test line updates | Critical Banner "Test failed. {reason}" and the last-test line; the form is kept |
| Save changes | Primary "Save changes" | `PUT …/sso` with the settings and mappings; `If-Match` with the version [DID · Conventions] | `sso.manage` (org) | none, unless it would lock people out (J5-Q4) | Toast "Single sign-on saved" | Alert toast "Couldn't save single sign-on" with "Retry"; field errors under the fields; a 412 shows "Someone else changed these settings. Reload to see them." |
| Turn on or off | Switch | Changes the form; saved with Save changes | `sso.manage` (org) | none | The fields enable or disable | — |
| Add a mapping | Secondary small "Add a mapping" | Adds an empty row, focus on its group | `sso.manage` (org) | none | The row appears | — |
| Remove a mapping | Row `x` IconButton | Removes the row from the form; saved with Save changes | `sso.manage` (org) | none: the form is unsaved until Save changes | The row leaves; the live region says "Mapping removed" | — |
| Replace the secret | Tertiary small "Replace" | Shows an empty secret field | `sso.manage` (org) | none | The field opens, focused | — |
| Copy the redirect address | Copy IconButton | Writes the address to the clipboard | as viewing | none | The icon turns to a check for 2 seconds; the live region says "Redirect address copied" | The live region says "Couldn't copy. Select the address and copy it." |

Without `sso.manage` the page is A8, so no disabled form is needed.

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | settings loaded | Title "Single sign-on". Line "Let people sign in with their company account, and map directory groups to roles." Buttons "Test sign-in", "Save changes". Cards "Company sign-in" and "Group mapping". Switch "Turn on company sign-in". Labels "Protocol", "Issuer address", "Metadata address", "Client ID", "Client secret", "Redirect address", "Email domains". Help under Redirect address: "Allow this address in your directory." Help under Email domains: "People with these domains see the company sign-in on the sign-in page." Mapping line "People in a directory group get the role you choose." Headers "Directory group", "Role". Last-test line "Last test passed · 20 Nov 2026 · 06:02 (Asia/Riyadh)" |
| Loading | first load (slow scenario) | The line and the two cards in skeleton; `aria-busy="true"` on the content column |
| Empty | not configured (`notConfigured`) | In the first card the switch is off and the fields empty. In the mapping card: "No mappings yet" · "Add the groups from your directory and the role each one gets." · small secondary "Add a mapping". The last-test line: "Not tested yet" |
| Validation | Test or Save with a field wrong | Provider address: "Enter a full address, like https://login.company.com." Client ID: "Enter the client ID." Client secret: "Enter the client secret." Domains: "Enter a domain, like company.com." Group: "Enter the group's name." Role: "Choose a role." Duplicate group: "This group is already mapped." Input is kept; focus goes to the first message |
| Testing | after "Test sign-in" | The button keeps its label and shows its loading form; Banner (info) "Testing the connection…"; the form stays editable |
| Success, test | test passed | Banner as in section 7 |
| Error, test | test failed | Banner as in section 7. Reasons shown as the identity provider returns them; the shared lines apply for a timeout: "The request timed out." |
| Unsaved | the form differs from the saved copy | Warning Banner "You have unsaved changes." The unsaved-changes guard applies on links and on unload [06 §10] |
| Error | the load fails | In place of the cards: critical icon and "Couldn't load single sign-on" · the shared cause line and "Nothing was lost." (06 §9) · "Retry" |
| No permission | no `sso.manage` (org), or 403 | Access denied (A8) in place |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Offline and Stale do not apply: a change here needs no approval, and no figure ages.

## 9. Overlays and emails

- O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help for this page (proposed): "Single sign-on lets people use their company account. Test it before you save. A directory group gives its members the role you map."
- No O-overlay is named for this page. No email.
- Saving does not end anyone's session. When a removal in the directory takes effect is B19 (J5-Q5).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart; the header buttons at the end |
| Laptop, 1024 to 1279 | The icon rail; the menu column stays at the start (from 1024); the mapping table keeps both columns |
| Tablet, 768 to 1023 | The menu sheet; the settings list is a full-width secondary Button naming this page, first in the order, which opens it in place, with the content column under it; padding 24 [02 · DS4]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The header buttons sit under the line at full width, "Save changes" first. Each mapping row becomes a card: group, Role select, remove button [board tables]. The redirect address wraps anywhere |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`); reduced motion: fade [06 §4].
- Banners appear with a height and fade change over `--dur-menu`; reduced motion: no movement. A mapping row appears without motion. Toasts slide over `--dur-panel`; reduced motion: fade. Skeletons pulse, still under reduced motion [05 §8].

## 12. Accessibility

- `main` holds an `h1` "Single sign-on". Each card has an `h2`. The settings menu is `nav aria-label="Settings"` with `aria-current="page"`.
- Every field has a visible label; help and errors are linked with `aria-describedby`. The secret is never put in the DOM after saving: the field shows "Secret saved" as text.
- The mapping table has a caption through VisuallyHidden, `th` with `scope="col"`; each remove button is named "Remove the mapping for {group}". The test result and "Mapping removed" are announced in a `role="status"` region; a failed save is `role="alert"`.
- Keyboard order: the settings menu, "Test sign-in", "Save changes", the switch, the fields, the mappings, "Add a mapping". Focus returns to the group field of a new row; after a removal it goes to "Add a mapping".
- Status is icon plus word [MP 6.11]. `--focus-ring` on every control; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `single_sign_on` off the route is A9 and the menu entry is hidden | "J5 is not found with the flag off" |
| 2 | Without `sso.manage` (org) the page is A8 | Playwright: "J5 shows Access denied without sso.manage" |
| 3 | The saved settings and mappings show; the secret is never shown | "J5 loads the settings and hides the secret" |
| 4 | Test sends the form's current values and shows its result | "J5 tests the connection and shows the result" |
| 5 | Save validates, sends with `If-Match` and shows the toast | "J5 validates and saves" |
| 6 | A duplicate group is refused; a mapping can be added and removed | "J5 adds and removes mappings" |
| 7 | Unsaved changes show the banner and the guard | "J5 warns about unsaved changes" |
| 8 | Error, empty and failed-test states show their copy | "J5 shows its states" |
| 9 | Layout follows the widths; mappings become cards under 768 | Playwright: "J5 shows mappings as cards on a phone" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J5 passes accessibility checks in both themes" |

**Before the V1 build:**

- **J5-Q1 (architect) · Backlog B25, A1's company button.** One realm serves every organisation [0007 · B9]. Options: (a) A1 asks for the work email first and finds the organisation's provider by its email domain, so J5 holds a list of domains; (b) one button lists every organisation's provider (leaks customer names); (c) one realm per organisation. Recommendation: (a). The "Email domains" field exists only under (a). Proving the domain belongs to the organisation is also open.
- **J5-Q2 (architect) · How a mapping becomes a role.** Roles belong to workspaces [0007 · B9; 07b], while this page is the organisation's. Options: (a) each mapping names a workspace and a role; (b) one role for all workspaces; (c) mapping applies to the organisation admin role as well. Also open: whether a person with no mapped group can sign in, and what happens to a manually set role. Recommendation: (a), and no organisation admin by mapping.
- **J5-Q3 (architect) · What "Test" does.** Options: (a) fetch the provider's metadata and check the settings; (b) a full test sign-in in a new window that returns the person's groups. Recommendation: (b), since the mapping depends on groups being returned. The fields per protocol (OIDC: issuer, client ID, secret; SAML: metadata) are **inferred** and fixed with the contract at step 2.5.
- **J5-Q4 (user) · Lock-out.** Turning company sign-in on may lock out people who sign in with a password. Options: (a) Save needs a passing test of the same values; password sign-in stays for organisation admins; (b) no rule. Recommendation: (a).
- **J5-Q5 (architect) · Backlog B19.** A removal in the directory takes effect only at the next sign-in. Options: (a) bound the session lifetime, with the limit set by the architect; (b) plan SCIM for V1. The page shows no session setting until this is decided; if (a) wins, a "Session length" field may join this page.
- **J5-Q6 (user) · Who is created.** Whether a first sign-in creates a person with the mapped role, or only an invited person can sign in. Recommendation: invited only, so J3 stays the list of people. Also open: whether the audit log records each change to this page (recommended; the architecture names an append-only audit log).

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
