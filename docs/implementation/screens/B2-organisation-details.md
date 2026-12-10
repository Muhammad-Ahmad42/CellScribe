# B2 · Organisation details

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | B2 · Organisation details |
| Route | `/org/[organisationId]/setup/organisation`, route group `(setup)` [06b · B2] |
| Release | MVP (no flag) |
| Label | inferred [INV · B2]. The `kind` and `country` columns are inferred [07b §2]; the endpoints are **inferred** (04 §9.3 lists none for creating or changing an organisation) |
| Can see it | `organisations.manage` (org): Organisation admin [07b · 4] |
| Can act on it | Save and continue: `organisations.manage` (org), Organisation admin. Back: anyone who can see it. Sign out: anyone signed in |

## 2. Reference

Not designed. It follows "Sign-in and setup · A1 Sign in" [patterns · A1]: board `reference/extracted/boards/a1-sign-in.html`, screenshots `reference/screenshots/a1-sign-in--midnight.png` and `--daylight.png`; the error banner sits where `reference/screenshots/a1-sign-in--midnight--wrong-password.png` draws it. Fields follow the Inputs board: labels above, help and errors below, choices as radio rows [board inputs].

## 3. Purpose, entry points and exits

Confirm the organisation's name and record its type (operator or MSP) and its country [INV · B2].

- The organisation already exists: the CellScribe team created it with its name [02 · P30; 07b · `core.provision_organisation`]. B2 edits it; it never creates one.
- **Entry points.** B1 "Start setup" [06b · B2]; the address typed; the settings menu's organisation group, with `?from=settings` (P50).
- **Exits.** "Save and continue" opens Create workspace (B3). "Back" opens Welcome (B1).

## 4. Layout

The A1 card and page (B1, section 4). The card, in order:

1. Head, centred: the large logo; a Mist step line (`text-label`); the title (`text-page-title`); one line (`text-body`, Mist).
2. The banner slot: the critical or warning banner, as A1's wrong-password state places it [board a1-sign-in--wrong-password].
3. The form, fields 16 apart: Organisation name (input, 44 high); Type (a fieldset of two radio rows, each with a help line); Country (select, 44 high).
4. The primary button, full width, 44 high (`h-control-touch`, `text-sign-in-action`).
5. One row under it: a tertiary "Back" at the start and a tertiary "Sign out" (12/16) at the end, the sign-out B1 and B4 have [settled B4-2].

The footer and ground are B1's.

## 5. Components

- Kit: Card (sign-in form), Logo (lg), Field, Input (A1's 44 form), Checkbox in its radio form as the Inputs board draws it (a kit variant under DS6, no new value), Select, Button (primary touch block; tertiary), Banner (critical, warning), Toast, Skeleton, ErrorState. The page frame and card are A1's `AuthShell` and `AuthCard`, approved (P57) [A1 · section 5]. No new component here.
- Code home: feature `workspaces`: `components/organisation-details-form.tsx`, `schemas/organisation-details-schema.ts` (Zod), `services/organisation-service.ts` with `.mock.ts` and `.http.ts`, `store/organisation-store.ts` created under the `(setup)` layout and keyed by organisation [06 §6.3], `hooks/use-organisation-details.ts`. Copy in `setup` [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Organisation name | string | — | open text, trimmed, 2 to 120 characters (approved, P52); filled with the name the CellScribe team gave it | `GET /v1/organisations/{organisationId}` → `name`; written by `PATCH /v1/organisations/{organisationId}` (both **inferred**) | `features/workspaces/mocks/organisation.fixtures.ts` · `organisationProvisioned` ("Sample Telecom", no type, no country) |
| Type | enum `operator` · `msp` | — | radio rows "Operator" and "Managed service provider (MSP)"; none chosen at first | the same, `kind` [07b §2] | `organisationProvisioned` (null); `organisationDetailsSaved` (`operator`); `organisationMsp` (`msp`) |
| Country | string, ISO 3166-1 alpha-2 | — | the country's name in the locale through `lib/format` (`Intl.DisplayNames`), sorted by name, such as "Saudi Arabia" | the same, `country` [07b §2] | `organisationDetailsSaved` ("SA") |
| Version | integer | — | sent as `If-Match` on save | the same, `version` (**inferred**; Q3) | every fixture carries one |
| Problem with `errors[]` | problem+json | — | each error on its field | `PATCH` answer 422 [DID · Conventions] | `organisationInvalid` (422, `errors[]` on `name`) |

**Field rules** (approved, P52; Zod; server `errors[]` land on the same fields, and what was typed stays) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Organisation name | required | "Enter the organisation's name" |
| | at least 2 characters after trimming | "Use at least 2 characters" |
| | at most 120 characters | "Use 120 characters or fewer" |
| Type | one of the two | "Choose the type of organisation" |
| Country | one from the list | "Choose a country" |

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Save and continue | Primary button "Save and continue" (the inventory's "Continue" [INV · B2]), or Enter in a field | Zod check. If a value changed: `PATCH` with `If-Match`, the session store refreshes `/v1/me` (the name may have changed), then B3. If nothing changed: B3 at once, with no write (**proposed**). The API records the change on the organisation's audit chain [07b · `audit.org_event`; 0009 · C7] | `organisations.manage` (org) | none | B3 opens; a polite live region says "Details saved" | Validation: messages under the fields, focus on the first. 412: warning banner. 5xx or time-out: critical banner. 429: toast. Input kept in every case [06 §6.2] |
| Save | The primary button, when `from=settings` (P50) | `PATCH` with `If-Match`; `/v1/me` refreshes; the person stays on the page | `organisations.manage` (org) | none | Toast "Details saved" | As "Save and continue" |
| Back | Tertiary "Back" | Opens B1 | — | the shared unsaved-changes guard when a field changed [06 §10] | B1 opens | — |
| Sign out | Tertiary "Sign out" | Ends the session, then A1 (B1's action) | signed in | the same guard when a field changed | A1 opens | Critical banner "Couldn't sign you out. Try again." |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | details loaded (default scenario; empty scenario returns `organisationProvisioned`) | Step line "Step 1 of 3". Title "Organisation details". Line "Confirm the name, then add the type and country." Labels "Organisation name"; "Type" with "Operator" · help "You run your own network" and "Managed service provider (MSP)" · help "You run networks for operators"; "Country" with placeholder "Choose a country". Button "Save and continue". Tertiaries "Back" and "Sign out" |
| Loading | details loading (slow scenario) | The card in skeleton: head lines, three fields (a 12 label and a 44 block each), a 44 button; `aria-busy="true"` |
| Error | the details fail to load (error scenario) | In the card: critical icon and "Couldn't load the organisation details" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry" |
| Validation | Zod, or a 422 with `errors[]` (`organisationInvalid`) | The messages in section 6, under their fields; the field border turns critical; focus moves to the first invalid field |
| Error on save | 5xx on save (error scenario on write) | Critical banner: "Couldn't save the details. Nothing you typed was lost. Try again." |
| Error on save, time-out | no answer in time | Critical banner: "The request timed out. Nothing you typed was lost. Try again." |
| Conflict | 412: the details changed since they loaded | Warning banner: "These details changed since you opened them. Your input is kept; save again to keep it." |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |
| No permission | `organisations.manage` missing, or 403 on load (no-permission scenario) | Access denied (A8) in place [06 §3.3] |
| Success | saved | B3 opens; the live region says "Details saved" |
| From settings | `?from=settings` (P50) | No step line. The button reads "Save". "Back" returns to the page it came from |

Empty, Partial data, Not enough data, Stale, Waiting for approval and Offline do not apply: the page edits one record and holds no list, figures or data age.

## 9. Overlays and emails

- O14 Session ending, at the root [06 §4]. If the session ends, the typed values are kept as a draft (P35) and come back after A6 and sign-in; the draft is keyed by organisation (Q4).
- No other overlay. No email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred at 420; the country list opens below its trigger as a glass listbox at the trigger's width |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; touch targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The card fills the width inside the layout's inline padding (B1, section 10); radio rows and their help lines stack; the listbox stays within the viewport and scrolls; the button stays full width |

## 11. Motion

- The card appears without motion, as on B1: `(setup)` has no page-change preset.
- The select's listbox fades over `--dur-menu`; reduced motion: instant.
- The button shows the spinner (`animate-spinner`) while saving and keeps its label, as A1's; a visually hidden status says "Saving the details". Under reduced motion the spinner holds still.
- Banners and messages appear without motion. No list stagger.

## 12. Accessibility

- The form is labelled by the title. Type is a `fieldset` with the legend "Type"; native radios move with the arrow keys; each help line is tied by `aria-describedby`.
- The country select is labelled "Country" and supports typing a name to jump (Radix Select typeahead).
- Errors: `aria-invalid` and `aria-describedby` on the field; the first invalid field takes focus on submit. Banners use `role="alert"`; the saved message uses `role="status"`.
- While saving, the button carries `aria-busy="true"` and keeps focus.
- Keyboard order: name, the two radios, country, Save and continue, Back, Sign out, then the footer. `--focus-ring` on each. AA in both themes; the card is solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The name comes filled from the organisation; type and country start empty on a new organisation | "B2 fills the provisioned name and leaves type and country empty" |
| 2 | Submitting with no type and no country shows both messages under their fields and focuses the first | "B2 shows each required message under its field" |
| 3 | A name under 2 or over 120 characters shows its message | "B2 checks the length of the organisation name" |
| 4 | A 422 puts `errors[]` on the named fields and keeps every typed value | "B2 maps server errors to their fields" |
| 5 | A 5xx shows the critical banner and keeps every typed value | "B2 keeps the typed values after a server error" |
| 6 | A 412 shows the warning banner and keeps the input | "B2 keeps the input after a conflict" |
| 7 | A valid change sends `PATCH` with `If-Match`, refreshes `/v1/me` and opens B3 | Playwright: "B2 saves the details and opens Create workspace" |
| 8 | An unchanged form opens B3 without a write | "B2 skips the save when nothing changed" |
| 9 | Back with a changed field triggers the unsaved-changes guard | "B2 guards unsaved changes on Back" |
| 10 | No serious or critical axe violation in both themes at 1440 and 390, with and without errors | Playwright: "B2 passes accessibility checks in both themes" |
| 11 | Opened from the settings menu, B2 shows no step line, saves with "Save" and stays on the page | "B2 saves from the settings menu without the step line" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "B2 at the test widths" |

**Open questions**

Approved by the user on 19 Nov 2026 (02 §12):

- Q1 · Field rules (P52): name 2 to 120 characters; country from the ISO 3166-1 list, shown by name.
- Q2 · Editing the details after setup (P50): B2 is added to the settings menu's organisation group, opening in the setup layout without the step line.

Settled by ADR 0010 (20 Nov 2026):

- **Q4 · ADR 0010 (06 Q25):** (a); the draft key is user, scope (workspace, organisation or none) and form; cleared on send; passwords, tokens and mailbox credentials never.

Settled in the group review (main thread, 19 Nov 2026):

- Q3: `core.organisation` gets `version` (07b §2), as every changed resource does [0007 · B8].
- Q5: no write when nothing changed.

**Built in batch 3.2** (25 Nov 2026):

- The draft holds only what the person changed; fields nobody touched follow the organisation as the server holds it, and only changed fields are sent, also after a 412 (ADR 0018).
- A 422 that names no field of this page shows the failure banner. A refused Select takes focus once the form is idle.
- The step line stands above the title, outside the heading.
