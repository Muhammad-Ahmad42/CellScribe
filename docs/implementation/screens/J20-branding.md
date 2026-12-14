# J20 · Branding

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J20 · Branding [INV · J20] |
| Route | `/w/[workspaceId]/settings/branding`, route group `(app)`, inside C1 with Settings current; "Branding" current in the settings menu's "Workspace" group [06b · J20; C1 §4.4] |
| Release | MVP (no flag): the operator's name and logo on reports. The full white-label, with the name, logo and colours across the workspace, reports and field app, is V2 under `white_label` and is not drawn here [INV · J20; 02 · I11; 06b · Flags] |
| Label | confirmed [INV · J20: upload a logo, preview a report]. `delivery.branding` holds the name and logo [07b · 1]; `BrandMark` is approved (P65). The endpoints, the logo rules and removing a logo are **inferred** or approved, P84 (J20-Q1 to J20-Q4) |
| Can see it | `branding.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4] |
| Can act on it | Change the name, upload, replace or remove the logo: `branding.manage`, WA [07b · 4] |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design]: `reference/extracted/boards/inputs.html` · Upload (the Dropzone and its file row) and · Text fields; `cards.html`. The preview is G2's brand head, built on `BrandMark` [G2 §4.1, §5]. Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`; G2 has no capture, so its brand head is checked against G2's spec.

## 3. Purpose, entry points and exits

Let an admin set the operator's name and logo that every report carries, and see how a report's head shows them [INV · J20; PLAN · Functionality map, Reports: "branded per operator"].

- **Where it shows.** On the reports delivery builds: the Excel and PDF files and G2's preview [INV · J20; 07b · 1: `delivery.branding` for J20, G2, M4]. A report keeps the branding it was built with, so G2 shows a sent report as sent [G2 §6].
- **Entry.** The settings menu; the address typed. (G2-Q7 asked how J20 previews a report: approved, P84.)
- **Exits.** Any settings page or rail area; the guard when a change is not saved [06 §10].

## 4. Layout

Inside C1. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); the content column takes the rest of main (864 at 1440), a stack, gap 20, with no narrower cap. Below 1024 they stack, the menu's full-width secondary Button "Branding" first.

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order: the `column` variant from 1024; below, the `disclosure` variant | `SettingsMenu` |
| Page header, plain | Title "Branding"; Mist line "The operator's name and logo on reports." | `PageHeader` |
| Banner slot | View only, conflict, partial save, save error (section 8) | `Banner`, `ViewOnlyBanner` |
| Branding card | Card 18 × 20 (`py-card-block px-card-inline`), title "On reports", fields 16 apart: "Name on reports" (Input 40); "Logo": with a logo, a RuleRow list (file, size and pixels, uploaded) and the actions secondary sm "Replace the logo" and tertiary danger-quiet sm "Remove the logo"; with none, the Inputs board's Dropzone; a chosen file in E3's row grid (24 · name and size · 200 for its state) with IconButton "Remove {name}". Foot: primary "Save branding", then the Mist `text-meta` line | `Card`, `Field`, `Input`, `Dropzone`, `RuleRow`, `Button`, `IconButton` |
| Report preview | Card with no padding, as G2's report frame: a head (title "Report preview", Mist hint), then G2's brand head: padding 14 16 12 20 (`pt-card-head-start pe-4 pb-3 ps-card-inline`), wraps, gap 12: `BrandMark`, the name in 600 14/20 over "Times in {zone} · UTC{offset}" in 12/16 Mist | `Card` `p-0 overflow-hidden`, `BrandMark` |

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card, Field, Input, Dropzone with its drag-over state (P64), RuleRow (P14), Button (primary; secondary sm; tertiary danger-quiet sm), IconButton (sm), Banner (warning, critical), ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, `ActionButton`, `Gate`; `BrandMark` (approved, P65: variants `logo` and `name`, the logo 40 high, at most 160 wide, `object-contain`); `SettingsMenu` (C1 §5). O13 is a kit composition [06 §2.2]. No new component.
- G2's brand head (`report-brand-head.tsx` in `reports`) is the same composition, so under P39 it moves to `components/ui` beside `BrandMark` and both pages use it [MP 6.4].
- Code home, feature `admin` [06 §2.2]: `components/branding-form.tsx`, `logo-field.tsx`, `branding-preview.tsx`; `schemas/branding-schema.ts`; `lib/logo-checks.ts` (type, size and height in the browser); `services/branding-service.ts` (`get`, `saveName`, `uploadLogo`, `removeLogo`; `.mock.ts`, `.http.ts`); `store/branding-store.ts` in the workspace registry; `hooks/use-branding.ts`. Copy in `admin`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Branding | `{ display_name, logo_url, logo, version }` | — | the card and the preview | `GET /v1/workspaces/{ws}/branding` (**inferred**: `delivery.branding` [07b · 1]) | `features/admin/mocks/branding.fixtures.ts` · `brandingFixtures.withLogo` |
| Name on reports | string | — | trimmed, 2 to 120 (proposed, as P52's operator name); in the preview 600 14/20, truncated with a tooltip | → `display_name`; with no branding row, the operator name (approved, P84); written by `PATCH …/branding` with `If-Match` (**inferred**) | "Sample Telecom" (B3's operator, G2's brand head) |
| Logo | `{ file_name, media_type, width_px, height_px, size_bytes, uploaded_at, uploaded_by_name }` or null | pixels; bytes | "sample-telecom.png · 0.1 MB · 320 × 80 px"; "Uploaded 18 Nov 2026 · 07:30 by Muhammad Aziz" | → `logo` | `.withLogo` (a 320 × 80 placeholder made in the fixture, as G2: no media is downloaded); `.nameOnly` |
| Logo image | a same-origin path | — | `BrandMark` `logo`; `alt=""`, the name beside it | → `logo_url`, through the forwarder [06 §16; ADR 0005] (**inferred**, as G2) | as above |
| Chosen file | the browser's `File`, its object URL and its pixel size | bytes; pixels | the row's name and "0.2 MB"; the preview shows it before saving | — (the browser; nothing is stored in the browser [ADR 0004]) | Playwright files made in the test: `logo-wide.png` (400 × 80), `logo-small.png` (60 × 30), `logo.svg`, `logo-large.png` (3 MB) |
| Upload | multipart `logo` | — | — | `POST …/branding/logo` with `If-Match` and an `Idempotency-Key` (**inferred**). The file is scanned first (waiting for the scan fails closed), decoded with a pixel limit in a worker, re-encoded to PNG with all metadata stripped, and kept as a master at most 512 px high plus the email derivative (80 px high, at most 20 KB, inline). Only the re-encoded file is served or embedded (ADR 0010 · J20-Q5; P84's PNG or JPEG up to 2 MB stands, with 2,000 × 2,000 px as the pixel limit) | the mock keeps it in memory |
| Remove | — | — | — | `DELETE …/branding/logo` with `If-Match` (**inferred**; removal approved, P84) | — |
| Zone | IANA zone | — | the preview's hint, as G2 | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.setupAdmin`, `.workspaceAdminOnly`, `.engineerNoApprovals`, `.twoWorkspaces` |
| Error | `AppError`, `errors[]` | seconds | section 8 | problem+json | `problemFixtures.timeout`, `.rateLimited`, `.contentChanged` (412, proposed in J6); `brandingFixtures.logoRefused` (415 on `logo`) |

**Rules** (Zod and the browser's checks before sending; the API's `errors[]` on the same fields; input kept):

| Field | Rule (approved, P84) | Message under the field |
| --- | --- | --- |
| Name on reports | required; 2 to 120 | "Enter the name to show on reports" · "Use 2 to 120 characters" |
| Logo | PNG or JPEG | "Use a PNG or JPEG file." |
| | at most 2 MB | "Larger than the 2 MB limit." |
| | at most 2,000 × 2,000 pixels | "Larger than 2,000 × 2,000 pixels." |
| | at least 80 pixels high, so it stays sharp at 40 | "Use an image at least 80 pixels high." |

Scenarios: default `.withLogo`; empty `.nameOnly`; error (503); slow; no permission (403); partial and stale behave as default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Change the name | The "Name on reports" Input | Changes the draft; the preview follows as typed | `branding.manage` | none | The preview shows the name | The rule's message under the field |
| Choose a logo | "Choose a file", a drop on the Dropzone, or "Replace the logo" | The browser checks type, size and height; a file that passes shows "Ready to save" and the preview shows it; one that fails shows its reason and is never sent | `branding.manage` | none | The status says "{name} ready to save. The preview shows it." | The row's line (section 8) |
| Take the chosen file off | IconButton "Remove {name}" on the chosen row | Back to the saved logo, or to the Dropzone | `branding.manage` | none | The status says "{name} removed" | — |
| Save branding | Primary "Save branding" | Zod check; the logo's `POST` first when a file is chosen, then the name's `PATCH` with the version it returns, each with `If-Match` and a key [06 §6.4] | `branding.manage`; disabled "Nothing to save yet" until a change | none | Toast "Branding saved"; the preview drops its unsaved line | 415, 413, 422: under the field. 412: conflict banner. The logo saved, the name not: partial-save banner. 5xx: critical banner. 429: alert toast. Input kept |
| Remove the logo (approved, P84) | Tertiary danger-quiet sm "Remove the logo" | Opens O13's short form; on confirm, `DELETE …/branding/logo` | `branding.manage` | O13, short form (section 9) | Toast "Logo removed"; the preview shows the name alone | Alert toast "Couldn't remove the logo" with "Retry"; 412: conflict banner |
| Open another page | The settings menu, the rail | Navigates | the entry's capability | the guard when a change is not saved [06 §10] | The page changes | — |
| Retry | An error state's "Retry" | Reads the branding again | `branding.read` | none | The card fills | The error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the read answers, with a logo | Title "Branding". Card "On reports": "Name on reports", help "Shown beside the logo at the head of every report."; "Logo" rows "File" · "sample-telecom.png", "Size" · "0.1 MB · 320 × 80 px", "Uploaded" · "18 Nov 2026 · 07:30 by Muhammad Aziz"; "Replace the logo", "Remove the logo"; "Save branding"; line "Reports built from now on use this name and logo. Reports already sent keep theirs." Preview: title "Report preview", hint "The head of every report, with this name and logo."; the brand head with "Times in Asia/Riyadh · UTC+03:00" | default |
| No logo | `logo` null | The Dropzone: "Drop a PNG or JPEG file here, or" with "Choose a file"; Mist line "Up to 2 MB and 2,000 × 2,000 pixels, at least 80 pixels high. Reports show it 40 pixels high and up to 160 wide. CellScribe saves it as a PNG without its metadata." The preview shows the name alone (`BrandMark` `name`) | empty |
| Chosen file | a file passed the checks | The row: the name, its size, "Ready to save"; the preview's hint gains the Mist line "Showing changes not saved yet." | default, after choosing |
| Refused file | a check fails | Warning pill `triangle-alert` "Wrong type", "Too large" or "Too small", with the rule's line under the name | the test files |
| View only | no `branding.manage` | ViewOnlyBanner: "**View only.** {requiredRoles} can change the branding." The Input read-only; the Dropzone and the logo actions hidden; Save hidden | `meFixtures.engineerNoApprovals` |
| Loading | first read | The header; the card's two fields as a 12 label over a 40 Skeleton; the preview's brand head as a 40 block beside two lines; `aria-busy="true"` | slow |
| Error | the read fails | In the content column: ErrorState "Couldn't load the branding" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" | error |
| Saving | requests running | The button keeps its label in its loading form; a status says "Saving the branding"; the fields are read-only until the answers | slow |
| Saved | every part answers | Toast "Branding saved" | default |
| Partial save | the logo saved, the name failed | Warning banner: "**The logo was saved; the name wasn't.** The name is still in the form. Try again." | error for one feature, on write |
| Conflict | 412 | Warning banner: "**The branding changed since you opened it.** The preview now shows the latest saved branding. Your changes are kept; save again to apply them." | `problemFixtures.contentChanged` |
| Error on save | 5xx or time-out | Critical banner: "Couldn't save the branding. Your changes are kept. Try again." | error on write |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| No permission | no `branding.read`, or 403 | A8 in place; a 403 on save refreshes `/v1/me` and shows "You can't change the branding." | no permission |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | Branding holds no data age, figures or approvals | — |

## 9. Overlays and emails

- **O13 Confirm destructive action**, short form, for "Remove the logo" (approved, P84): title "Remove the logo?"; body "Reports built from now on show the name alone. Reports already sent keep their logo."; buttons "Keep the logo" and "Remove the logo". On cancel focus returns to "Remove the logo"; on confirm, to the Dropzone's "Choose a file". 06b's O13 row gains J20.
- O14 at the root; the typed name is kept as a draft under P35, while a chosen file is not and must be chosen again (inferred: a draft holds only typed text [0009 · C14]). The frame's O1 to O4. O4's help (**proposed**): "The operator's name and logo on reports. Changes apply to reports built from now on."
- J20 sends no email. Whether M4 carries the logo is for the M4 spec [07b · 1].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Menu column first, with the content column beside it, 20 apart (864 at 1440); the preview's brand head on one row |
| Laptop, 1024 to 1279 | Icon rail, padding 24; as desktop |
| Tablet, 768 to 1023 | Menu sheet; the `disclosure` menu first, then the content column; cards at full width; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The Dropzone keeps "Choose a file" as its main control. The logo actions and "Save branding" at full width. The preview's brand head stacks, as G2's does |

## 11. Motion

05 §8 only; no list stagger. Page change: the template's preset (fade alone when reduced). The Dropzone's drag-over colours at `--dur-fast`. The preview changes at once, with no fade. O13: scale 0.98 to 1 with a fade over the plain scrim at `--dur-panel` (fade when reduced). The button's spinner while saving (still when reduced). Toasts slide at `--dur-panel` (fade when reduced); skeletons pulse (still when reduced).

## 12. Accessibility

- `h1` "Branding"; the card a `section` labelled "On reports"; the preview a `section` labelled "Report preview". The preview's logo is decorative (`alt=""`), since the name sits beside it, as on G2.
- The Dropzone is not a focus stop; "Choose a file" is the keyboard path, its hidden input named "Choose a PNG or JPEG logo" [E3 §12]. "Remove {name}" is named with the file's name; after it, focus returns to "Choose a file".
- One polite `role="status"`: "{name} ready to save. The preview shows it.", "{name} refused: {line}", "Saving the branding". Toasts `role="status"`, failures `role="alert"`; banners announce once.
- Keyboard order: the settings menu, "Name on reports", "Choose a file" or "Replace the logo", "Remove the logo", a chosen row's "Remove", "Save branding". `--focus-ring` everywhere; AA in both themes, the name and hint included over the preview card; solid surfaces under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The card shows the name and the logo's file, size and upload line; the preview shows `BrandMark` with the zone hint | "J20 shows the branding and its preview" |
| 2 | With no logo the Dropzone shows its copy and the preview the name alone | "J20 shows the name alone with no logo" |
| 3 | Typing a name or choosing a file updates the preview before saving, with the unsaved line | "J20 previews changes before saving" |
| 4 | An SVG, a 3 MB file and a 30-pixel-high image are refused with their lines and never sent | "J20 refuses a logo that breaks the rules" |
| 5 | Save sends the logo, then the name, each with `If-Match` and a key; the toast shows | "J20 saves the logo and the name" |
| 6 | A wide logo shows at 160 wide and 40 high in the preview | Playwright: "J20 caps a wide logo at 160 pixels" |
| 7 | "Remove the logo" opens O13's short form, and on confirm the preview shows the name alone | Playwright: "J20 removes the logo after confirming" |
| 8 | A partial save, a 412 and a failed save show their banners and keep the input | "J20 keeps changes when a save fails" |
| 9 | An engineer sees the page read-only with the view-only banner; without `branding.read`, A8 | "J20 is view only without branding.manage" |
| 10 | No V2 branding part renders with `white_label` off | "J20 shows only the MVP branding" |
| 11 | The five widths behave as section 10 | Playwright: "J20 at the test widths" |
| 12 | No serious or critical axe violation in both themes, with and without a logo, and with O13 open | Playwright: "J20 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J20-Q1 · P84:** the name on reports is its own value, starting as the operator name.
- **J20-Q2 · P84:** a logo is PNG or JPEG, at most 2 MB, at least 80 px high, and never SVG in the MVP. "2 MB" is decimal, 2,000,000 bytes (P236; contract batch 5.8); the API judges the type from the bytes, ignores the declared type, answers 503 with Retry-After when the virus scan is down, and keeps serving an old `?version=` after a change or a removal.
- **J20-Q3 · P84:** "Remove the logo", after O13's short form, goes back to the name alone.
- **J20-Q4 · P84:** the preview is a report head on the page, as G2 draws it (answers G2-Q7).

**Settled by ADR 0010 (20 Nov 2026):**

- **J20-Q5 · ADR 0010:** re-encode: decode with a pixel limit in a worker, re-encode to PNG, strip all metadata, keep a master at most 512 px high and the mail derivative; only the re-encoded file is served (served same-origin as `logo_url`, G2-Q6). Kept against the memo: P84's formats and size stand (PNG or JPEG, at most 2 MB, at least 80 px high); the memo's WebP and 1 MB were not taken. The limit is 2,000 × 2,000 px. Uploads are scanned before parsing (E3-Q2).

**Settled in the group review (main thread, 20 Nov 2026):**

- G2's report head moves to `components/ui` under P39, as section 5 says, since J20 shows it as its preview.

**For a later step:**

- **J20-Q6 · Contract (step 2.5):** the branding read and its writes; one call or two for a save. **Step 2.1:** the content security policy allows `blob:` images, for the preview of a file not yet saved [06 §16].
- **J20-Q7 · V2, `white_label`:** the accent colour with its contrast check, the sender name and domain with their SPF and DKIM records, the report cover and footer, and a custom domain [DID · White-label; 02 · I11].

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`branding-*`). The preview is G2's head, now `components/ui/report-brand-head.tsx`. `logo_url` is held to the versioned logo path (security review S4); the mock serves no image there (P241).
