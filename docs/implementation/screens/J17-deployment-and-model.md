# J17 · Deployment and model

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J17 · Deployment and model |
| Route | `/org/[organisationId]/deployment`, route group `(app)`, inside the app frame (C1) with the last workspace's rail and Settings current (P53) [06b · J17; C1 · 4.5] |
| Release | V1, flag `self_hosted`, read from the organisation's `flags` [06b · Flags; 0009 · C12]. The flag is on only for self-hosted installs. With it off the route is Page not found (A9) and the settings entry is hidden [06 §8] |
| Label | confirmed [INV · J17; PLAN · Functionality map]. The read, its fields and the update list are **inferred** (no endpoint is named for this page [04 · 9.3]) |
| Can see it | `deployments.read` (organisation): Organisation admin only [07b · 4] |
| Can act on it | Nothing is changed here. "View versions" is the page itself (J17-Q2). The one link, to J21, needs `service_health.read` in the last workspace |

## 2. Reference

Not designed. It follows "Forms and settings" in its read-only form: Cards of RuleRows from the Cards board [board cards; 05 §10.1] and, for the versions, the table form of E7 [patterns · E7]. The settings menu is the C1 `SettingsMenu` (C1 · 4.4, for approval with this group). Pills and the loading, error and empty forms follow the Cards board [02 · P12]. Screenshots to read: `reference/screenshots/cards--midnight.png` and `cards--daylight.png`.

## 3. Purpose, entry points and exits

Show a self-hosted install's CellScribe version, the open-weight model it runs, and the updates available [INV · J17].

- **What the model is.** The model gateway sends calls to an open-weight model on site, Gemma 4 or Qwen3 served by Ollama or vLLM; the prompts and the number check are the same as in the SaaS offering [ARCH · Stack, Deployment]. In SaaS the page does not exist.
- **Updates.** Self-hosted clients receive a release as a bundle and run one upgrade script, which checks disk space, the version and a fresh backup and rolls back on failure. In air-gapped mode updates arrive by file transfer [ARCH · Upgrades, The self-hosted bundle].
- **Errors and support.** Self-hosted installs keep errors local (P38). Vendor support is off by default; the customer's admin may create a support user and grant access. Air-gapped installs get the diagnostic bundle only (P37) [02 · P37, P38].
- **Entry points.** The settings menu's Organisation group; the address typed.
- **Exits.** The settings menu; "Open service health" opens J21 for the last workspace, where support access and the diagnostic bundle live [06b · J21].

## 4. Layout

Inside C1. Main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width.

1. **Settings menu.** From 1024, a 240-wide column at the start, with the content column beside it, 20 apart (`gap-page-region`); below 1024 the menu is a full-width secondary Button "Deployment and model" first, then the content column (C1 · 4.4).
2. **Content column** (`min-w-0`), taking the rest of main with no narrower cap, a stack, gap 20, holding items 3 to 5.
3. **Page header**, plain, first in the content column: the title and a Mist line [patterns · Page header].
4. **Banner slot**: the stale banner (section 8).
5. **Body**, a row that wraps, gap 20, top aligned [patterns · E7]:
   - **Install card**, `flex: 2 1 600px`: the title "This install", then RuleRows "CellScribe version", "Mode", "Model", "Model runtime".
   - **Versions card** in the same column, below: a table (card frame, `overflow-hidden`) with the columns "Version", "Released", "Status". The installed version is the first row. Under the table, a Mist paragraph.
   - **Side card** `aside`, `flex: 1 1 300px`: the title "Errors and support", RuleRows "Error reports" and "Vendor support", and a small tertiary link "Open service health".

## 5. Components

- Kit [components; 05 §10]: PageHeader, Card, RuleRow, Table, Pill (neutral, outline), Banner (info), StaleBanner, Button (secondary, tertiary), Tooltip, Link, Skeleton, LoadingState, EmptyState, ErrorState, `Gate`, `ActionButton` [06 §8].
- Approved, used as is: `SkipLink`. For approval with this group: **SettingsMenu** (C1 · 5), used by J17, J18 and J19 with no further variant.
- No component is proposed.
- Code home: feature `admin` [06 §2.2]: `components/deployment-page.tsx`, `components/install-card.tsx`, `components/versions-table.tsx`, `components/support-card.tsx`, `services/deployment-service.ts` (`.mock.ts`, `.http.ts`), `store/deployment-store.ts`, `hooks/use-deployment.ts`. Copy in `admin`.

## 6. Data

Dates are shown as "10 Nov 2026" in the last workspace's time zone, named in a tooltip on the page line and in the accessible name (P59). Organisations hold no zone of their own (J17-Q6).

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Version | string | — | as given, tabular figures, "1.4.2" | `GET /v1/organisations/{organisationId}/deployment` → `version` (**inferred**; J17-Q1) | `features/admin/mocks/deployment.fixtures.ts` · `deploymentConnected` |
| Mode | enum `connected`, `air_gapped` | — | neutral pill: "Connected", "Air-gapped". Confirmed that the install has the two modes [ARCH · The self-hosted bundle] | the same, `mode` (**inferred**) | `deploymentConnected`, `deploymentAirGapped` |
| Model | `{ name, runtime }`: strings | — | "Gemma 4"; runtime "Ollama" or "vLLM" [ARCH · Stack] | the same, `model` (**inferred**; J17-Q3) | `deploymentConnected` |
| Updates | array `{ version, released_at }`; `released_at` RFC 3339, UTC | — | rows in the table; newest first | the same, `updates[]` (**inferred**; J17-Q1) | `deploymentConnected` (1.5.0, 10 Nov 2026), `deploymentUpToDate` (none) |
| Update check | RFC 3339, UTC, or null | — | "Checked 18 Nov at 06:00"; null in air-gapped mode | the same, `checked_at` (**inferred**) | `deploymentConnected`, `deploymentAirGapped` (null) |
| Stale mark | boolean | — | selects the stale banner | the same, `stale` (**inferred**) | `deploymentStale` |
| Error reports | fixed | — | "Kept on this install" [02 · P38] | none: a statement, not a read | — |
| Vendor support | derived from `mode` | — | connected: "Off unless an admin grants access"; air-gapped: "Diagnostic bundle only" [02 · P37] | none | — |
| Last workspace, its zone, its `service_health.read` | ID; IANA zone; capability | — | the J21 link and the zone line | `GET /v1/me` → `workspaces[]` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdminSelfHosted` (**proposed** name); `meFixtures.orgAdminSaas` for the flag-off case |

Scenarios: default `deploymentConnected` (one update), up to date `deploymentUpToDate`, air-gapped `deploymentAirGapped`, stale `deploymentStale`, slow, error (503), no permission (403), flag off (`meFixtures.orgAdminSaas`). Partial data and Not enough data do not apply.

When the install names no self-hosted model, `getDeployment` answers 503 `/problems/self-hosted-model-not-set-up`, shown as the error state (finish-fast wave 2).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| View versions | Opening the page | The Versions card lists the installed version and the updates available (J17-Q2) | `deployments.read` | none | The table shows | The error state (section 8) |
| Open service health | Small tertiary "Open service health" | Opens J21 for the last workspace [06b · J21] | `service_health.read` in that workspace | none | J21 opens | Disabled with its reason: "Open it from a workspace you belong to." for an organisation admin with no membership; "Ask a workspace admin." otherwise |
| Retry | "Retry" in an error | Reads the page again | as viewing | none | The page shows | The error stays |

No update is installed from the web: the upgrade script runs on the server [ARCH · Upgrades].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | the read succeeded | Title "Deployment and model". Line "The version this install runs, the model it uses and the updates available." Cards "This install", "Versions", "Errors and support". RuleRows "CellScribe version", "Mode", "Model", "Model runtime". Table caption "Versions of CellScribe". Headers "Version", "Released", "Status". Status pills "Installed" (outline), "Available" (neutral). Paragraph "Updates arrive as a bundle. The upgrade script checks disk space, the version and a fresh backup, and rolls back if it fails." Side RuleRows "Error reports" · "Kept on this install"; "Vendor support" · "Off unless an admin grants access" |
| Air-gapped | `mode` air_gapped | Pill "Air-gapped". Paragraph "Updates arrive by file transfer. This install never calls out." Row "Vendor support" · "Diagnostic bundle only". Update rows are not shown; the table holds the installed row. Mist line "Update check: not used in air-gapped mode" |
| Up to date | `updates` empty | Under the table: "CellScribe is up to date." (a true empty list, not a missing read) |
| Loading | first load (slow scenario) | The line and the three cards in skeleton, in their own layout; `aria-busy="true"` |
| Stale | `stale` true | StaleBanner "Stale data. Updates last checked {date} at {time} ({zone}). Check the install's connection." |
| Error | the read fails | In the content: critical icon and "Couldn't load the deployment" · the shared cause line, then "Nothing was lost." (06 §9) · "Retry". The settings menu stays |
| No permission | no `deployments.read`, or 403 | Access denied (A8) in place, in `main` |
| Flag off | `self_hosted` off for the organisation | Page not found (A9); the settings entry is hidden |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Empty (as a missing page), Validation, Success, Waiting for approval and Offline do not apply: nothing is entered, approved or changed here, and a lost connection is an error.

## 9. Overlays and emails

- The frame's O1 to O4 (C1) and O14 Session ending at the root [06 §4]. O4's help for this page: "This page shows the version and model of your own CellScribe install."
- No overlay is opened and no email is sent. M10 does not cover updates [INV · M10].
- Live updates: the store reads on mount; no event refreshes it.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart; the install and versions cards beside the side card |
| Laptop, 1024 to 1279 | The icon rail; the side card drops under the versions card |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the settings menu is a full-width disclosure Button, first in the order, with the content column under it; cards in one column; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The versions table becomes cards [board tables]: version and status pill, then "Released {date}". RuleRows stack label over value |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the layout [06 §4]; reduced motion: fade.
- The settings disclosure opens with a height and fade change over `--dur-menu`; reduced motion: no movement. Skeletons pulse, still under reduced motion. Nothing else moves [05 §8].

## 12. Accessibility

- `main` holds an `h1` "Deployment and model". The settings menu is `nav aria-label="Settings"` with `aria-current="page"` on this entry. The table has a caption.
- Keyboard order: the skip link, the settings menu, the cards in reading order, "Open service health". `--focus-ring` on every control.
- Mode and version status are word plus icon, never colour alone [MP 6.11]. The stale banner is `role="status"`; an error is `role="alert"`.
- A disabled link keeps focus and gives its reason on hover and focus. AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `self_hosted` off for the organisation the route is A9 and the settings entry is hidden | "J17 is not found with the flag off" |
| 2 | Without `deployments.read` the page is A8 | "J17 shows access denied without the capability" |
| 3 | The page shows the version, mode, model and runtime | "J17 shows the install" |
| 4 | An available update is listed with its date; none gives "CellScribe is up to date." | "J17 lists updates and the up-to-date line" |
| 5 | Air-gapped mode shows file transfer, no update rows and "Diagnostic bundle only" | "J17 explains the air-gapped mode" |
| 6 | A stale read shows the stale banner with the zone named | "J17 shows the stale banner" |
| 7 | "Open service health" is disabled with its reason without `service_health.read` | "J17 explains the disabled service health link" |
| 8 | Loading, error and rate-limit states show their copy | "J17 shows its states" |
| 9 | The table becomes cards under 768; the menu is a disclosure under 1024 | Playwright: "J17 adapts at 1024 and 390" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J17 passes accessibility checks in both themes" |

**Before the V1 build:**

- **J17-Q1 (architect) · Updates.** How an install learns that an update exists, and what the read holds, are not in the sources: the bundle is delivered and installed by script, and air-gapped installs receive it by file transfer. The endpoint and fields above are **inferred**. Options: (a) the install reads a release list from a CellScribe address when connected, and nothing when air-gapped; (b) the operator records the available version by hand. Recommendation: the architect decides at step 2.5.
- **J17-Q2 (user) · What "View versions" lists.** The inventory gives the action and no detail. Options: (a) the installed version and the updates available; (b) also the past installed versions with their dates. Recommendation: (a); (b) needs an upgrade history the sources do not hold.
- **J17-Q3 (user) · The model's facts.** The inventory says "the open-weight model in use". Options: (a) name and runtime; (b) also its weights licence (Apache 2.0, with a separate licence on the largest Qwen3 model [ARCH · Third-party components]) and whether it runs on a GPU or the CPU (a hardware question the architecture lists as open). Recommendation: (a).
- **J17-Q4 (architect) · Where the facts come from.** Whether the API reads the version and the model from the install's settings or from the model runtime's own health report, and how it knows the install is self-hosted for the flag [0009 · C12].
- **J17-Q5 (user) · Link to service health.** An organisation admin with no membership has no workspace for J21. Recommendation: the link is disabled with the reason in section 7.
- **J17-Q6 (user) · Time zone.** An organisation has no zone, so dates use the last workspace's (P53). Options: that zone, or UTC named. Recommendation: the last workspace's zone, named.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
