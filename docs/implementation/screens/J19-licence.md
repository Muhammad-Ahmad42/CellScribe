# J19 · Licence

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J19 · Licence |
| Route | `/org/[organisationId]/licence`, route group `(app)`, inside the app frame (C1) with the last workspace's rail and Settings current (P53) [06b · J19; C1 · 4.5] |
| Release | V1, flag `plans_and_licence`, read from the organisation's `flags` [06b · Flags; 0009 · C12]. With it off the route is Page not found (A9) and the settings entry is hidden [06 §8]. What the licence allows arrives as capabilities, not as a flag [0009 · C12] |
| Label | confirmed [INV · J19; PLAN · Functionality map]. The reads, the upload, the rejection reasons and the empty form are **inferred** (the source names `GET /licence` only [DID · Endpoints]) |
| Can see it | `licence.read` (organisation): Organisation admin only [07b · 4] |
| Can act on it | Upload a new licence: `licence.manage`, Organisation admin only [07b · 4] |

## 2. Reference

Not designed. It follows "Forms and settings": Cards of RuleRows [board cards; 05 §10.1] and the upload drop area of the Inputs board [board inputs · Upload], used as E3 uses it. The settings menu is the C1 `SettingsMenu` (C1 · 4.4, for approval with this group). Banners follow the Cards board's `Banner`. Screenshots to read: `reference/screenshots/cards--midnight.png`, `inputs--midnight.png` and their `--daylight` pairs.

## 3. Purpose, entry points and exits

Show the signed licence file in force (cell limit, features, expiry) and let an Organisation admin upload a new one [INV · J19].

- **How it works.** A licence is a JSON file signed with Ed25519: organisation, features, cell and workspace limits, expiry, grace days and key ID. The public key ships inside each release, and the check runs at start-up and daily, offline, and never calls home [ARCH · Licence signing, Decisions 15]. After expiry comes a 30-day grace period with banners, then read-only mode; data is never deleted [ARCH · Licence signing].
- **Who owns it.** The commercial module owns plans, licences and metering [07 §2, §3]. A licence near expiry raises M10 (V1) [INV · M10], and the architecture's alert is "Expiry within 30 days: renew; notify the client admin" [ARCH · Operations].
- **Entry points.** The settings menu's Organisation group; the link in M10 [06b · Emails]; the address typed.
- **Exits.** The settings menu; "See cell usage" opens J18.

## 4. Layout

Inside C1. Main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width.

1. **Settings menu.** From 1024, a 240-wide column at the start, with the content column beside it, 20 apart (`gap-page-region`); below 1024 a full-width secondary Button "Licence" first, then the content column (C1 · 4.4).
2. **Content column** (`min-w-0`), taking the rest of main with no narrower cap, a stack, gap 20, holding items 3 to 5.
3. **Page header**, plain, first in the content column: the title and a Mist line.
4. **Banner slot** (only for expiring, grace or read-only), full width of the content column, above the cards.
5. **Body**, a row that wraps, gap 20, top aligned [patterns · E7]:
   - **Left column**, `flex: 2 1 600px`: the **Licence card** (title "Licence in force"; RuleRows "Licensed to", "Status", "Expires", "Cell limit", "Workspace limit", "Grace period", "Key ID"), then the **Features card** (title "Features"; a RuleRow per feature, "Included"), then the **Upload card**.
   - **Side card** `aside`, `flex: 1 1 300px`: the title "How the licence works", RuleRows "Offline", "Checked", "After expiry", and a small tertiary "See cell usage".
   - **Upload card**, in the left column: title "Upload a new licence", a Mist line, the Dropzone for one file, the chosen file's row (name, size, an IconButton "Remove {name}"), a Field error line, then "Install licence" (primary) and "Cancel" (tertiary) at the end.

## 5. Components

- Kit [components; 05 §10]: PageHeader, Card, RuleRow, Pill (success, warning, critical), Banner (warning, critical, info), Dropzone, Field, Button (primary, tertiary, small tertiary), IconButton (sm), Toast, Tooltip, Link, Skeleton, LoadingState, EmptyState, ErrorState, `Gate`, `ActionButton` [06 §8].
- The Dropzone is E3's, with one file: the hidden `input type="file"` has no `multiple`, and the drag-over state is the one approved in P64. The kit lists no single-file variant; none is needed.
- For approval with this group: **SettingsMenu** (C1 · 5), used as it is.
- No component is proposed.
- Code home: feature `admin` [06 §2.2]: `components/licence-page.tsx`, `components/licence-card.tsx`, `components/licence-features-card.tsx`, `components/licence-upload-card.tsx`, `services/licence-service.ts` (`.mock.ts`, `.http.ts`), `store/licence-store.ts`, `hooks/use-licence.ts`, `schemas/licence-file.ts`. Copy in `admin`.

## 6. Data

Dates are "30 Jun 2027" in the last workspace's time zone, named in a tooltip on the page line and in the accessible name (P59; J19-Q7). Figures use tabular numerals.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Licensed to | string | — | the organisation name in the file | `GET /v1/organisations/{organisationId}/licence` → `licensed_to` (path **inferred**; the read is confirmed as `GET /licence` [DID · Endpoints]) | `features/admin/mocks/licence.fixtures.ts` · `licenceValid` ("Sample Telecom") |
| State | enum `valid`, `expiring`, `grace`, `read_only`; the API decides | — | pill with icon: success "Valid", warning "Expires soon", warning "Grace period", critical "Read-only" | the same, `state` (**inferred**; the web never works it out) | `licenceValid`, `licenceExpiring`, `licenceGrace`, `licenceReadOnly` |
| Expiry | RFC 3339, UTC | — | "30 Jun 2027" | the same, `expires_at` | the four above |
| Read-only from | RFC 3339, UTC, or null | — | "5 Dec 2026"; shown in the grace banner and as a Mist line under Expires | the same, `read_only_from` (**inferred**: expiry plus grace days) | `licenceGrace` (expired 5 Nov 2026, read-only from 5 Dec 2026), `licenceReadOnly` (expired 15 Oct 2026) |
| Cell limit | integer or null | cells | "5,000 cells"; null is a dash with the tooltip "The licence sets no limit." | the same, `limits.cells` | `licenceValid` (5,000), `licenceNoLimits` (null) |
| Workspace limit | integer or null | workspaces | "10 workspaces"; null as above | the same, `limits.workspaces` | `licenceValid` (10) |
| Grace period | integer | days | "30 days" | the same, `grace_days` | `licenceValid` (30) |
| Key ID | string | — | mono, as given | the same, `key_id` | `licenceValid` ("key-2026-01", **proposed**) |
| Features | array `{ id, label }` | — | one RuleRow each, "Included" | the same, `features[]` | `licenceValid` (Ask CellScribe, Knowledge base, Single sign-on, Field app; **proposed** labels) |
| No licence | `licence: null` | — | the empty state | the same | `licenceNone` |
| Upload | multipart `file`; `Idempotency-Key` | — | one file; limit 1 MB (**proposed**, J19-Q3) | `POST /v1/organisations/{organisationId}/licence` (**inferred**) | `licenceUploaded` (replaces the state with `licenceValid` renewed to 30 Jun 2028) |
| Upload rejection | problem types `/problems/licence-malformed`, `-signature-invalid`, `-wrong-organisation` | — | the Field message in section 8 | the same (**inferred**; J19-Q2) | `licenceRejections` |
| Last workspace, its zone | ID; IANA zone | — | the zone line | `GET /v1/me` → `workspaces[]` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdminSelfHosted` (**proposed** name) |

The clock is `clockFixtures.referenceMorning`, 18 Nov 2026 · 08:40 Asia/Riyadh (so `licenceExpiring` expires on 10 Dec 2026, 22 days on).

**Mock rule** (Phase 3): the mock upload answers by the file's name: `malformed`, `bad-signature` and `other-organisation` give the three rejections; any other name is accepted [06 §7]. The write changes an in-memory copy and raises a mock event.

Scenarios: default `licenceValid`, expiring, grace, read-only, no licence, slow, error (503), no permission (403), upload rejected. Partial data, Not enough data and Stale do not apply: the licence is a file on the install.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Choose a file | The Dropzone, or "Choose file" | The file's row appears; the browser checks size (J19-Q3); "Install licence" enables | `licence.manage` | none | The status says "{name} ready" | Field error (section 8); the file is not sent |
| Install licence | Primary "Install licence" | `POST …/licence`; the API verifies the signature and the organisation, then installs. The page shows the new licence | `licence.manage` | none: the API verifies the file first, and the old licence stays on record (J19-Q4) | Toast "Licence installed · expires {date}"; banners clear; focus returns to the Licence card heading | Field error from the problem type; other failures an alert toast "Couldn't install the licence" with "Retry"; the file is kept |
| Remove the chosen file | IconButton "Remove {name}" | Clears the row | `licence.manage` | none | The status says "{name} removed" | — |
| Cancel | Tertiary "Cancel" | Clears the file and any error | `licence.manage` | none | — | — |
| See cell usage | Small tertiary | Opens J18 [06b · J18] | `usage.read` | none | J18 opens | Disabled with its reason |

Without `licence.manage` the Dropzone and "Install licence" show disabled, with the reason on hover and focus: "Ask an organisation admin." [06 §8]. An upload stays possible in read-only mode, since it is how the install recovers (J19-Q5).

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | state `valid` | Title "Licence". Line "The signed licence file this install runs on." Cards "Licence in force", "Features", "Upload a new licence", "How the licence works". RuleRows "Licensed to", "Status", "Expires", "Cell limit", "Workspace limit", "Grace period", "Key ID". Features RuleRow value "Included". Upload line "Choose the licence file you were sent. CellScribe checks its signature on this install." Dropzone "Drop a licence file here, or" with small secondary "Choose file". Side RuleRows "Offline" · "Works with no connection"; "Checked" · "At start-up and every day"; "After expiry" · "30 days of warnings, then read-only. Your data is kept". Link "See cell usage" |
| Expiring | state `expiring` (within 30 days) | Warning pill "Expires soon". Banner (warning): "**Your licence expires on {date}.** Upload a renewed licence before then." |
| Grace | state `grace` | Warning pill "Grace period". Banner (critical): "**Your licence expired on {date}.** CellScribe becomes read-only on {readOnlyDate}. Upload a renewed licence." |
| Read-only | state `read_only` | Critical pill "Read-only". Banner (critical): "**Your licence has expired and CellScribe is read-only.** Your data is kept. Upload a renewed licence to continue." |
| Loading | first load | The line and cards in skeleton, 56 high rows; `aria-busy="true"` |
| Empty | `licence` null (J19-Q1) | In the Licence card: "No licence file" · "This organisation has no licence file. Upload one if it runs a self-hosted install." · small secondary "Choose file" (disabled with its reason without `licence.manage`). The Features card is hidden |
| Validation | the chosen file | Too large: "This file is too large." Wrong type: "Choose a licence file." Nothing chosen: "Choose a file." Input is kept |
| Upload rejected | problem types | `-malformed`: "This isn't a CellScribe licence file." `-signature-invalid`: "This licence's signature doesn't match. Ask for a new file." `-wrong-organisation`: "This licence is for another organisation." Under the Dropzone, `role="alert"` |
| Success | an install | The toast, then the page shows the new values |
| Error | the read fails | In the content: critical icon and "Couldn't load the licence" · the shared cause line, then "Nothing was lost." (06 §9) · "Retry". The settings menu stays |
| No permission | no `licence.read`, or 403 | Access denied (A8) in place. An admin without `licence.manage` sees the page with the upload disabled |
| Flag off | `plans_and_licence` off | Page not found (A9); the settings entry is hidden |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Stale, Partial data, Not enough data and Offline do not apply.

## 9. Overlays and emails

- The frame's O1 to O4 (C1) and O14 Session ending [06 §4]. O4's help for this page: "The licence file sets how many cells and which features this install may use."
- No overlay is opened; the upload is an inline card.
- **M10 Service alert** (V1) is triggered by this page's subject, not by the page: it is sent when the licence is within 30 days of expiry, to the client admin, and links to this page with the organisation ID [INV · M10; 06b · Emails; ARCH · Operations]. Its copy belongs to M10's spec.
- The upload card keeps a chosen file on navigation within the page; the unsaved-changes guard applies [06 §10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart; the cards beside the side card; RuleRows in two columns of label and value |
| Laptop, 1024 to 1279 | The icon rail; the side card drops under the upload card |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the settings menu is a full-width disclosure Button, first in the order, with the content column under it; one column; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. RuleRows stack label over value; the Dropzone shows "Choose file" only; "Install licence" at full width |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the layout [06 §4]; reduced motion: fade.
- A banner, the file row and the settings disclosure open with a height and fade change over `--dur-menu`; reduced motion: no movement. The drag-over state changes colour only. Toasts slide over `--dur-panel`; reduced motion: fade. Skeletons pulse, still under reduced motion [05 §8].

## 12. Accessibility

- `main` holds an `h1` "Licence". The settings menu is `nav aria-label="Settings"` with `aria-current="page"` here. Banners are `role="status"`; an upload rejection and a failed install are `role="alert"`.
- Keyboard order: the skip link, the settings menu, the banner's link if any, the cards, the Dropzone's "Choose file", "Install licence", "Cancel", "See cell usage". The Dropzone is operable by keyboard through its button; the drop is an extra, not the only way. Errors link to the Dropzone with `aria-describedby`.
- State is word plus icon, never colour alone [MP 6.11]. `--focus-ring` on every control; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `plans_and_licence` off the route is A9 and the entry is hidden | "J19 is not found with the flag off" |
| 2 | Without `licence.read` the page is A8 | "J19 shows access denied without the capability" |
| 3 | The page shows holder, state, expiry, limits, grace days, key ID and features | "J19 shows the licence" |
| 4 | Expiring, grace and read-only show their pill and banner copy | "J19 warns before and after expiry" |
| 5 | A null limit is a dash with a reason, never zero | "J19 tells a missing limit from zero" |
| 6 | Choosing a file enables install; a file over the limit shows its message | "J19 validates the chosen file" |
| 7 | A valid upload installs, toasts and refreshes; each rejection shows its line and keeps the file | "J19 installs a licence and shows rejections" |
| 8 | Without `licence.manage` the upload is disabled, focusable, with a reason | "J19 explains the disabled upload" |
| 9 | Upload works in the read-only state | "J19 accepts an upload when read-only" |
| 10 | Error, empty and rate-limit states show their copy | "J19 shows its states" |
| 11 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J19 passes accessibility checks in both themes" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "J19 at the test widths" |

**Before the V1 build:**

- **J19-Q1 (architect) · SaaS and self-hosted.** `plans_and_licence` covers J18 and J19 together, but a SaaS organisation has a subscription and a self-hosted one has a licence file. Options: (a) both pages show for both, each with its empty state; (b) J19 shows only when the install is self-hosted and J18 only when SaaS, which needs a second flag or a capability. Recommendation: (a) for V1, with the empty copy above (inferred).
- **J19-Q2 (architect) · Upload.** The sources name `GET /licence` only. The upload endpoint, the rejection reasons, whether an older or already expired file is refused, and whether the install is audited (a licence change to the organisation chain) are **inferred**. `commercial.install_licence` is named for renewal with no user present [07b · 3]; whether a user's upload uses it is open.
- **J19-Q3 (user) · File type and size.** The sources give a JSON file and no extension or size. Options: accept `.json` and `.lic` up to 1 MB (proposed); or any type up to 1 MB. Recommendation: `.json` up to 1 MB, and the API decides the rest.
- **J19-Q4 (user) · Confirmation.** Options: (a) install at once, as written; (b) confirm with O13 when the new file lowers a limit or comes sooner than the current expiry. Recommendation: (a): the API verifies, and the old licence stays on record. (b) needs the API to say which case applies.
- **J19-Q5 (architect) · Read-only mode.** Whether an upload is allowed once the install is read-only. It must be, or the install cannot recover; the architecture does not say it.
- **J19-Q6 (user) · Banners elsewhere.** The sources say "banners" after expiry. Whether they appear on every page (a C1 change), or on J19 and in M10 only, is not decided. This spec draws them on J19 only.
- **J19-Q7 (user) · Time zone.** An organisation has no zone, so dates use the last workspace's (P53), named. Alternative: UTC named.
- **J19-Q8 (user) · The usual yearly true-up.** Self-hosted installs produce a signed usage file for the yearly true-up [ARCH · Other flows]. The inventory places no download for it on J18 or J19. Options: add "Download usage file" to J19; leave it to the operator's command. Recommendation: raise it with J18-Q6 and decide once.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
