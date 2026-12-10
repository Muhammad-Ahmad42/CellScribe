# J15 · Integrations

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J15 · Integrations [INV · J15] |
| Route | `/w/[workspaceId]/settings/integrations`, route group `(app)`, inside the app frame (C1), with the settings menu's "Workspace" group [06b · J15] |
| Release | V1, flag `integrations` [06b · J15, Flags]. With the flag off the route is Page not found (A9) and the menu entry is hidden [06 §8] |
| Label | confirmed [INV · J15; PLAN · Functionality map "Ticketing integration", "Chat channels", "API and MCP server"]. `GET POST /integrations`, `POST /integrations/{id}/test` and `GET POST DELETE /api-keys` are confirmed [DID · Endpoints]. The fields per connection, the scope list and the key table's columns beyond scopes and expiry are **inferred** (section 6) |
| Can see it | Connections: `integrations.read`, Readers. Integration keys: `api_keys.manage`, Workspace admin; there is no read capability for keys, so the section is hidden from others [07b · 4] |
| Can act on it | Connect and test: `integrations.manage` (WA). Create and revoke a key: `api_keys.manage` (WA) [07b · 4]. Everyone else sees the connections with the actions disabled and their reason [06 §8] |

## 2. Reference

Not designed. It follows "Forms and settings · the Inputs and Cards boards" [reference-design], with the lists as the Tables board's plain table. Pattern: one Card per kind, as D12's page and J5 compose them. Boards: `reference/extracted/boards/cards.html`, `inputs.html`, `tables.html`, `dialogs-and-feedback.html`. Screenshots: `reference/screenshots/cards--midnight.png`, `cards--daylight.png`.

## 3. Purpose, entry points and exits

Connect the workspace to the client's ticketing system and chat channels, and give the operator's own agent platform keys with limited scopes [INV · J15].

- **Ticketing:** ServiceNow (OAuth), Jira Service Management (API token), other tools by email-to-ticket or a signed webhook [ARCH · Integrations]. **Chat:** Microsoft Teams (Entra ID app) and Slack (bot token); the plan also names WhatsApp (J15-Q1) [ARCH · Integrations; PLAN · Functionality map].
- **Keys:** stored hashed with scopes and expiry, shown once [DID · Authentication; 04b `core.api_key`]. They are looked up by hash only, and a key that is unknown, revoked or expired gets the same answer [0009 · C3]. A key opens the API and the MCP server (`mcp:read`) and never signs in to the interface [INV · Roles].
- Tickets are opened from cases, and cases are left out for now (P8); `workflow.ticket_link` still points at a case, so a connection can be saved and tested here before any ticket is opened [04b; D10's later step].
- **Entry points.** The settings menu; J2 for each person's chat choices (J2 reads the connections made here); the address typed.
- **Exits.** J2 (inferred link); the settings menu.

## 4. Layout

Inside C1; main as the shell gives it, 1180 wide at most, padding 24 × 28 × 40, regions 20 apart [patterns · shell].

Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Integrations" first.

1. **Settings menu** (`SettingsMenu`, `column` from 1024, 240 wide) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, beside it, taking the rest of main with no narrower cap (864 wide at 1440), a stack, gap 20, holding items 3 to 8.
3. **Page header**, plain, first in the content column: the title and a Mist line.
4. **Card "Ticketing"**, padding 18 × 20: a head row with the `h2` and "Connect a ticketing tool" (secondary small); one row for each connection: IconTile 40, name (600 14/20), the kind as a Mist line, a status Pill, "Last tested {time}" in Mist, and a secondary small "Test".
5. **Card "Chat channels"**: the same form, with "Connect a chat channel".
6. **Connect panel** (only while open): a Card above the card it belongs to, padding 18 × 20, gap 14: the kind Select, the fields of that kind (6.1), "Connect" (primary) and "Cancel" (tertiary).
7. **Card "API keys"** (only with `api_keys.manage`): a head row with the `h2` and "Create a key" (primary small); a Mist line "For your own agent platform. A key never signs in to CellScribe."; the **create panel** when open; a table in a card frame: Name, Scopes, Expires, Created, and a "Revoke" action; a footer row with "Show more".
8. **The new key**: right after creating, a success Banner above the table holds the key once (section 8).

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1), `Card`, `IconTile`, `Table`, `Input`, `Select`, `Field`, `Checkbox`, `Button` (primary, secondary, tertiary, secondary small), `IconButton` (copy), `Pill` (success, warning, critical, neutral, outline), `Banner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. O13 has its own spec.
- No new component. The shown-once key is a `Banner` with a mono `Input` (read only) and a copy `IconButton`. The three sections are separate `SectionBoundary` parts, so one failing leaves the others working.
- Code home: feature `admin` [06 §2.2]: `components/connection-list.tsx`, `connect-panel.tsx`, `api-key-table.tsx`, `create-key-panel.tsx`, `new-key-banner.tsx`, `services/integrations-service.ts` and `api-keys-service.ts` (each with `.mock.ts`, `.http.ts`), `store/integrations-store.ts` and `api-keys-store.ts`, `hooks/use-integrations.ts`, `use-api-keys.ts`, `schemas/connection.ts`, `create-key.ts`. Copy namespace `admin`.

## 6. Data

### 6.1 Connections

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Connections | array | — | Rows grouped by `category` `ticketing` or `chat` | `GET /v1/workspaces/{workspaceId}/integrations` [DID · Endpoints] → `data[]` | `features/admin/mocks/integrations.fixtures.ts` · `integrationsSample` |
| Kind | enum | — | "ServiceNow", "Jira Service Management", "Other ticketing tool", "Microsoft Teams", "Slack" [ARCH · Integrations]; WhatsApp: J15-Q1 | `data[].kind` (**inferred** enum) | `integrationsSample` |
| Name | string | — | 500, truncated with a tooltip | `data[].name` (**inferred**) | `integrationsSample` |
| Status | enum `connected`, `needs_attention`, `not_tested` | — | Pills: success with a check "Connected"; warning with a triangle "Needs attention"; neutral with a clock "Not tested" (**inferred**) | `data[].status` (**inferred**) | `integrationsSample`; `integrationsNeedsAttention` |
| Last tested | RFC 3339, UTC | — | "Last tested 20 Nov 2026 · 06:02", workspace zone named in the Mist line; dash "Not tested yet" | `data[].last_tested_at` (**inferred**) | `integrationsSample` |
| Connect fields | per kind | — | ServiceNow: client ID and secret (OAuth); Jira: account and API token; Teams: Entra ID app details; Slack: bot token; other ticketing: the allowlisted address or the signing secret [ARCH · Integrations "Auth"]. The exact fields, and a chat channel's name, are J15-Q2 | `POST /v1/workspaces/{workspaceId}/integrations` [DID · Endpoints] | `integrationsSample` (mock write adds a row) |
| Secrets | write-only strings | — | Never returned. A saved secret reads "Secret saved" | the same | — |
| Test result | `ok` or `failed` with a reason | — | Toast or Banner (section 7) | `POST …/integrations/{integrationId}/test` [DID · Endpoints] | `integrationTestOk`; `integrationTestFailed` |

### 6.2 Keys

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Keys | page of keys | — | 50 a page [DID · Conventions] | `GET /v1/workspaces/{workspaceId}/api-keys` [DID · Endpoints] → `data[]`, `next_cursor` | `features/admin/mocks/api-keys.fixtures.ts` · `apiKeysSample`; `apiKeysLong` (60, fixed seed) |
| Name | string | — | 500; truncated with a tooltip (**inferred**: a key needs a name to be recognised) | `data[].name` (**inferred**) | `apiKeysSample` ("Operations agent platform") |
| Scopes | array of strings | — | Pills in words: "Read issues", "Write tickets", "Read through MCP" [INV · Roles; DID · MCP server]; the list and its names are J15-Q3 | `data[].scopes` [04b `core.api_key`]; the choices in `GET …/api-keys/scopes` (**inferred**) | `apiKeysSample`; `scopeChoices` |
| Expires | RFC 3339, UTC | — | "Expires 20 Feb 2027"; an expired key reads "Expired 3 Nov 2026" in a warning Pill | `data[].expires_at` [04b] | `apiKeysSample`; `apiKeysExpired` |
| Created by, created at | display name; RFC 3339 | — | "Created by {name} on 18 Nov 2026" | `data[].created_by`, `created_at` (**inferred**) | `apiKeysSample` |
| New key | string | — | Returned once in the `POST` response; shown in the Banner and then gone | `POST /v1/workspaces/{workspaceId}/api-keys` [DID · Authentication "shown once"] | `newKeyOnce` (a fixed fake value, labelled as such) |
| Revoke | — | — | `DELETE …/api-keys/{keyId}` | [DID · Endpoints] | `apiKeysSample` (mock write removes the row) |
| Workspace time zone | IANA zone | — | Named in the Mist line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `meFixtures.workspaceAdminOnly` |

A key's hash and its full value are never returned after creation. Whether a key shows a short tail to recognise it, its last use, and revoked keys in the list are J15-Q4.
Scenarios: default `integrationsSample` and `apiKeysSample`, empty `integrationsEmpty` and `apiKeysEmpty`, partial (needs attention) `integrationsNeedsAttention`, slow, error (503), no permission (403), test failed `integrationTestFailed`. Stale and Not enough data do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Connect | "Connect a ticketing tool" or "Connect a chat channel" opens the panel; "Connect" | `POST …/integrations`; the row appears with "Not tested" | `integrations.manage` | none | Toast "Connected · {name}" with "Test" | Alert toast "Couldn't connect {kind}" with "Retry"; field errors under the fields |
| Test | Secondary small "Test" | `POST …/integrations/{id}/test`; the status updates | `integrations.manage` | none | Toast "{name} answered." and the Pill "Connected" | Critical Banner on the row "{name} didn't answer. {reason}" and the Pill "Needs attention" |
| Create a key | "Create a key" opens the panel; name, scopes, expiry; "Create key" | `POST …/api-keys`; the new-key Banner shows the key once; the row joins the table | `api_keys.manage` | none | Banner "**Copy this key now.** It won't be shown again." and a Toast "Key created · {name}" | Alert toast "Couldn't create the key" with "Retry"; field errors under the fields |
| Copy the key | Copy IconButton in the Banner | Writes to the clipboard | `api_keys.manage` | none | The icon turns to a check; the live region says "Key copied" | The live region says "Couldn't copy. Select the key and copy it." |
| Hide the key | "I've copied it" in the Banner | Removes the Banner and the value from memory | `api_keys.manage` | none | Focus goes to the table | — |
| Revoke a key | "Revoke" on a row | O13 (long form, section 9), then `DELETE`; the row leaves | `api_keys.manage` | O13, the name typed | Toast "Key revoked · {name}" | Alert toast "Couldn't revoke the key" with "Retry"; the row stays |
| Show more | Tertiary small | Next 50 keys | as viewing | none | Rows added; focus stays | Inline "Couldn't load more keys." with "Retry" |

Without the capability, an action is shown disabled with its reason [06 §8]. How a connection is paused or removed is not in the inventory (J15-Q5).

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | loaded | Title "Integrations". Line "Connect ticketing and chat, and give your own agent platform a key. Times in Asia/Riyadh." Cards "Ticketing", "Chat channels", "API keys". Key line "For your own agent platform. A key never signs in to CellScribe." Table headers "Name", "Scopes", "Expires", "Created". Caption "API keys for {workspaceName}". Create labels "Key name", "Scopes", "Expires on"; scope labels "Read issues", "Write tickets", "Read through MCP" |
| Loading | first load (slow scenario) | Each card in skeleton: two rows; the table five rows, 48 high; `aria-busy="true"` per section |
| Empty, connections | none yet | In each card: "Nothing connected yet" · Ticketing card: "Connect your ticketing tool so issues can become tickets." Chat card: "Connect Teams or Slack to get alerts and approvals where your team works." · small secondary button with the card's own label (disabled with its reason without `integrations.manage`) |
| Empty, keys | none yet | "No keys yet" · "Create a key to let your own agent platform read from CellScribe." · small secondary "Create a key" |
| Partial data | a connection needs attention | Warning Pill "Needs attention" on the row; Banner above the card: "**{name} stopped answering.** CellScribe can't reach it until you test it again." |
| New key | after "Create key" | Success Banner: "**Copy this key now.** It won't be shown again." The key in a read-only mono field, the copy button, "I've copied it". Leaving the page loses the key; the unsaved-changes guard does not apply, so the Banner says "If you leave this page, you can revoke the key and create another." |
| Validation | connect or create form | Kind: "Choose a kind." Credentials: "Enter the {field}." Key name: "Enter a name for the key." Scopes: "Choose at least one scope." Expiry: "Choose an expiry date after today." Input is kept |
| Expired key | `expires_at` passed | Warning Pill "Expired" in the Expires cell; the key stays listed with "Revoke" |
| Error | a section's list fails | In that card: critical icon and "Couldn't load {the connections / the keys}" · the shared cause line and "Nothing was lost." (06 §9) · "Retry"; the other sections keep working |
| No permission | no `integrations.read`, or 403 | Access denied (A8) in place. Without `api_keys.manage` the keys card is not shown |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Offline and Stale do not apply here.

## 9. Overlays and emails

- **O13 Confirm destructive action**, long form, opens from "Revoke" [INV · O13; 06b · O13]. Passed: title "Revoke this key?"; body "Anything that uses “{name}” stops working at once. This can't be undone. The audit log keeps a record that you revoked it."; the field label "Type {value} to confirm", with the key's name as the value (approved, P102, O13's form); the typed name is the key's name; buttons "Keep the key" and "Revoke key". The key name is typed by an admin, so it is safe to ask for. On confirm the page sends the delete; on cancel, focus returns to "Revoke".
- O14 at the root; the frame's O1 to O4 (C1). O4's help (proposed): "Connect the tools your team already uses. A key lets your own agent platform use CellScribe within the scopes you choose. A key is shown once."
- No email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Menu column first, with the content column beside it, 20 apart; connection rows on one line; the key table with all columns |
| Laptop, 1024 to 1279 | The icon rail; the menu column stays at the start; "Created" folds under the name |
| Tablet, 768 to 1023 | The menu sheet; the settings menu is a full-width Button, first in the order, with the content column under it; padding 24 [02 · DS4]; the key table scrolls inside its frame [05 §6.2]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Connection rows stack: name, kind, Pill, then "Test" at full width. Key rows become cards [board tables]: name, scope Pills, "Expires…", "Created by…", then "Revoke". The new-key Banner shows the key wrapped, with the copy button under it |

## 11. Motion

- The page-change preset; reduced motion: fade [06 §4].
- The connect and create panels, and the new-key Banner, open with a height and fade change over `--dur-menu`; reduced motion: no movement. O13 uses the dialog preset (scale 0.98 to 1 and a fade) [02 · P41]; reduced motion: fade. Toasts slide over `--dur-panel`; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Integrations"; each card has an `h2`. The tables have captions through VisuallyHidden and `scope="col"`. Revoke buttons are named "Revoke the key {name}".
- The new key is in a read-only text field with a visible label "New key", focused when the Banner appears so it can be selected; the Banner is a `role="status"` region that announces "Key created. Copy it now. It won't be shown again." without reading the key aloud. Secrets are never put in an `aria-label`, a title or the URL.
- Status is a Pill with an icon and a word [MP 6.11]. Scopes are words in Pills. Test results announce in a `role="status"` region; failures in `role="alert"`.
- Keyboard order: the settings menu, then the cards from top to bottom; a panel takes focus on its first field when it opens and returns it to its trigger when closed.
- `--focus-ring`; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `integrations` off the route is A9 and the menu entry is hidden | "J15 is not found with the flag off" |
| 2 | Connections list with kind, status and last test; Test updates the status | "J15 tests a connection" |
| 3 | Connect validates and adds a row; secrets are never shown after saving | "J15 connects a tool and hides the secret" |
| 4 | Create key shows the key once; after "I've copied it" or a reload it cannot be found in the DOM | "J15 shows a new key once" |
| 5 | Revoke opens O13 and sends nothing until the key's name is typed; cancel returns focus | Playwright: "J15 revokes a key after confirming" |
| 6 | Without `api_keys.manage` the keys card is hidden; without `integrations.manage` the actions are disabled with a reason | "J15 respects the capabilities" |
| 7 | Scopes are chosen from the list; at least one is required; expiry must be in the future | "J15 validates the new key" |
| 8 | One failing section shows its error while the others work | "J15 isolates a failing section" |
| 9 | Empty, partial, no-permission states show their copy | "J15 shows its states" |
| 10 | Key rows become cards under 768 | Playwright: "J15 shows keys as cards on a phone" |
| 11 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J15 passes accessibility checks in both themes" |

**Before the V1 build:**

- **J15-Q1 (user) · WhatsApp.** The Product plan lists "Teams, Slack or WhatsApp" for chat, while the architecture's integration table lists Teams and Slack only. Options: (a) Teams and Slack; (b) add WhatsApp. Recommendation: (a). The kind list is Teams and Slack until decided.
- **J15-Q2 (architect) · Connection fields.** The sources give each system's authentication but not the fields (instance address, project, channel). The endpoints are named, their bodies are **inferred** and fixed with the contract at step 2.5. Whether a chat connection names a channel, and whether there are webhooks to manage here (`GET POST /webhooks` is in the same area of the interface design but not in the inventory's row) are also open. Recommendation: webhooks stay out of J15 until the inventory lists them.
- **J15-Q3 (architect) · Scopes.** The sources give two examples (read issues, write tickets) and `mcp:read`, in two forms [07b · 4]. The full list, its names and whether the page shows them as words are open. Options: (a) a list from the API (`scopeChoices`), words from the API; (b) fixed in the web. Recommendation: (a). The expiry rule (required or optional, longest allowed) is also open; recommendation: required, with a limit set by the architect.
- **J15-Q4 (user) · What a key row shows.** The sources give scopes and expiry. A short tail of the key, the last use and revoked keys are not in them. Options: (a) as drawn, with revoked keys leaving the list; (b) add a short tail and a last-used time. Recommendation: (a) until the table is extended in `04b`.
- **J15-Q5 (user) · Pausing or removing a connection.** The inventory names connect, create and revoke only. Options: (a) none in V1; (b) a "Disconnect" action confirmed by O13's short form. Recommendation: (b), since a connection that cannot be removed holds a credential for good.
- **J15-Q6 (user) · Tickets before cases.** Whether the ticketing card says that tickets open once cases arrive (P8). Recommendation: yes, a Mist line, wording agreed with the D10 step.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
