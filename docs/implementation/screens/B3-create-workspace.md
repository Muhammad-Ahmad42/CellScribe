# B3 · Create workspace

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | B3 · Create workspace |
| Route | `/org/[organisationId]/setup/workspace`, route group `(setup)` [06b · B3] |
| Release | MVP (no flag) |
| Label | confirmed [INV · B3; ARCH · Integrations, Hosted mailbox]. The Workspace name field is inferred (Q3). The mailbox address rule and the form of Region are approved (P47, P48). The endpoints are **inferred** (04 §9.3) |
| Can see it | `workspaces.manage` (org): Organisation admin [07b · 4] |
| Can act on it | Create the workspace: `workspaces.manage` (org), Organisation admin. Back and Cancel: anyone who can see it. Sign out: anyone signed in |

## 2. Reference

Not designed. It follows "Sign-in and setup · A1 Sign in" [patterns · A1]: board `reference/extracted/boards/a1-sign-in.html`, screenshots `reference/screenshots/a1-sign-in--midnight.png` and `--daylight.png`. The Inputs board draws three of its fields with their help lines: "Workspace name", "Mailbox address" and "Time zone" as "Asia/Riyadh · UTC+03:00" [board inputs].

## 3. Purpose, entry points and exits

Create an operator's workspace with its region, time zone and hosted mailbox address [INV · B3].

- **The hosted mailbox.** Email routing sends mail for the address to an edge worker in `apps/mail-edge`, which stores the raw message and calls the core with a signed webhook [ARCH · Integrations; 02 · P36]. The address names the workspace: `intake.resolve_mailbox(address)` returns it [07b §3; 0009 · C3]. In the data it is `intake.mailbox` of kind `routing` [04b · Values inside MVP tables].
- **Entry points.** B2 "Save and continue" in first-time setup; I1 "Create a workspace" [06b · B3], which adds `?from=workspaces` (**proposed**, Q6); the address typed.
- **Exits.** "Create the workspace" opens the new workspace's Setup checklist (B5) with a full page load, since entering another workspace reloads the page [ADR 0004]; its creator is now its admin member [0009 · C4]. "Back" opens B2 in first-time setup; "Cancel" opens I1 when `from=workspaces`.

## 4. Layout

The A1 card and page (B1, section 4). The card, in order:

1. Head, centred: the large logo; the Mist step line (first-time setup only); the title; one line that depends on the organisation's type.
2. The banner slot, as A1's wrong-password state places it.
3. The form, fields 16 apart, each input or select 44 high: Workspace name; Operator name; Region; Time zone; Mailbox address, an input for the part before the @, with the whole address shown in its help line (the domain is long, so no suffix sits inside the input).
4. The primary button, full width, 44 high.
5. One row under it: a tertiary "Back" (first-time) or "Cancel" (from I1) at the start, and a tertiary "Sign out" (12/16) at the end, as B2.

Footer and ground as B1.

## 5. Components

- Kit: Card (sign-in form), Logo (lg), Field, Input (44), Select (44, with typeahead), Button (primary touch block; tertiary), Banner (critical), Toast, Skeleton, ErrorState. The page frame and card are A1's `AuthShell` and `AuthCard`, approved (P57) [A1 · section 5]. No new component here (Q8).
- Code home: feature `workspaces`: `components/create-workspace-form.tsx`, `components/mailbox-address-field.tsx`, `schemas/create-workspace-schema.ts`, `services/workspace-service.ts` (`.mock.ts`, `.http.ts`), the organisation store of B2 for the type and the domain. The time zone list and its labels come from `lib/format`. Copy in `setup`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Organisation type | enum `operator` · `msp` · null | — | picks the line under the title | `GET /v1/organisations/{organisationId}` → `kind` (**inferred**; B2) | `features/workspaces/mocks/organisation.fixtures.ts` · `organisationDetailsSaved`, `organisationMsp` |
| Organisation name | string | — | fills Operator name when the type is `operator` (approved, P52) | the same, `name` | `organisationDetailsSaved` ("Sample Telecom") |
| Mailbox domain | string | — | in the help line after the @ | the same, `mailbox_domain` (**inferred**; Q4) | `organisationDetailsSaved` ("mail.cellscribe.example") |
| Workspace name | string | — | open text, trimmed, 2 to 80 characters (approved, P52) | `POST /v1/organisations/{organisationId}/workspaces` (**inferred**) → `name` | `features/workspaces/mocks/workspace.fixtures.ts` · `workspaceCreateRequest` ("North region") |
| Operator name | string | — | open text, trimmed, 2 to 120 characters (approved, P52) | the same, `operator_name` | `workspaceCreateRequest` ("Sample Telecom") |
| Region | string | — | open text, trimmed, 2 to 80 characters, approved (P48); `data_region` comes from the deployment and the contract | the same, `region` | `workspaceCreateRequest` ("North") |
| Time zone | string, IANA zone | — | "Asia/Riyadh · UTC+03:00": the zone, then its offset today, from `lib/format` [board inputs] | the same, `time_zone` [DID · Tenancy] | `workspaceCreateRequest` ("Asia/Riyadh") |
| Mailbox address, part before the @ | string | — | lowercase as typed; 3 to 40 letters, digits, dots or hyphens, starting and ending with a letter or digit, with no two dots or hyphens in a row and not on the reserved list (`postmaster`, `abuse`, `admin`, `no-reply`; the API holds it; 422 on the field, code `reserved_name`) (approved, P47, P185) | the same, `mailbox_local_part` | `workspaceCreateRequest` ("kpi-reports") |
| New workspace ID | uuid | — | builds the next address | 201 answer → `workspace.id` | `workspaceCreated` |
| New mailbox address | string | — | shown on B5 and B7 | 201 answer → `mailbox.address` | `workspaceCreated` ("kpi-reports@mail.cellscribe.example") |
| Problem with `errors[]` | problem+json | — | each error on its field | 409 for an address in use, 422 for other fields [DID · Conventions] | `mailboxAddressTaken` (409 on `mailbox_local_part`), `workspaceInvalid` (422) |

**Field rules** (approved, P52; Zod; server `errors[]` land on the same fields; what was typed stays) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Workspace name | required; 2 to 80 | "Enter a name for the workspace" · "Use 2 to 80 characters" |
| Operator name | required; 2 to 120 | "Enter the operator's name" · "Use 2 to 120 characters" |
| Region | required; 2 to 80 | "Enter the region this workspace covers" · "Use 2 to 80 characters" |
| Time zone | one zone from the list | "Choose a time zone" |
| Mailbox address | required | "Enter the part of the address before the @" |
| | the approved pattern (P47) | "Use 3 to 40 lowercase letters, digits, dots or hyphens, starting and ending with a letter or digit" |
| | 409 from the API | "That address is taken. Try another." |

**Defaults** (approved, P52): Time zone starts at the browser's zone when it is in the list; Operator name starts with the organisation's name when its type is `operator`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Create the workspace | Primary "Create the workspace" [INV · B3], or Enter in a field | Zod check, then `POST` with an `Idempotency-Key` made once per click and reused on its retries [06 §6.4]. The API creates the workspace, its hosted mailbox and the creator's admin membership, and records it on the organisation's audit chain [0009 · C4, C7; 07b §1, §3]. On 201 the web loads `/w/{workspaceId}/setup?created=1` (B5) with a full page load | `workspaces.manage` (org) | none | B5 opens with its "ready" banner (B5 spec) | 409 and 422: messages under the fields. 5xx or time-out: critical banner. 429: toast. Input kept in every case |
| Back | Tertiary "Back" (first-time setup) | Opens B2 | — | the unsaved-changes guard when a field changed [06 §10] | B2 opens | — |
| Cancel | Tertiary "Cancel" (`from=workspaces`) | Opens I1 | — | the same guard | I1 opens | — |
| Sign out | Tertiary "Sign out" | Ends the session, then A1 (B1's action) | signed in | the same guard | A1 opens | Critical banner "Couldn't sign you out. Try again." |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | the organisation loaded (default scenario) | Step line "Step 2 of 3" (first-time only). Title "Create a workspace". Line for `operator`: "A workspace holds one network or business unit, with its own data, people and reports." [DID · Table catalogue]. Line for `msp`: "Each operator you serve gets its own workspace. Start with one; add the others later from Workspaces." [INV · Roles, I1]. Fields: "Workspace name", placeholder "For example, North region", help "Shown in the top bar and on every report." [board inputs]; "Operator name", help "The network operator whose KPI files this workspace reads."; "Region", placeholder "For example, North", help "The part of the network this workspace covers."; "Time zone", help "Local days and report times follow this zone. You can change it later in workspace settings." [DID · Conventions; INV · J6]; "Mailbox address", placeholder "For example, kpi-reports", help "CellScribe reads the reports sent to {localPart}@{domain}." (before typing: "CellScribe reads the reports sent here: …@{domain}") [board inputs]. Button "Create the workspace". Tertiaries "Back" (or "Cancel") and "Sign out" |
| Loading | the organisation loading (slow scenario) | The card in skeleton: head lines, five fields (a 12 label and a 44 block each), a 44 button; `aria-busy="true"` |
| Error | the organisation fails to load (error scenario) | In the card: critical icon and "Couldn't load the workspace form" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry" |
| Validation | Zod, a 409 (`mailboxAddressTaken`) or a 422 (`workspaceInvalid`) | The messages in section 6, under their fields; focus moves to the first invalid field |
| Error on create | 5xx (error scenario on write) | Critical banner: "Couldn't create the workspace. Your input is kept. Try again." The retry reuses the `Idempotency-Key`, so the workspace is never created twice |
| Error on create, time-out | no answer in time | Critical banner: "The request timed out. Try again; the workspace won't be created twice." |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." Each person has a limit of tries, a refused or taken try included (P181), and past it the answer is 429 with Retry-After |
| Working | the request is running | The button keeps its label and shows its loading form, as A1's; a status region says "Creating the workspace"; the fields are read-only until the answer |
| No permission | `workspaces.manage` missing, or 403 (no-permission scenario) | Access denied (A8) in place |
| Success | 201 | B5 of the new workspace opens; B5 shows the confirmation |

Empty, Partial data, Not enough data, Stale, Waiting for approval and Offline do not apply: the page is one form.

## 9. Overlays and emails

- O14 Session ending, at the root. The typed values are kept as a draft and return after A6 (P35; key as B2's Q4).
- No other overlay. No email: the mailbox receives mail; it sends none.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred at 420; the time zone list opens as a glass listbox under its trigger and scrolls within the space the viewport leaves (no new height value) |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; touch targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The card fills the width inside the layout's inline padding (B1, section 10); the address help line wraps anywhere; the listbox stays inside the viewport; the button stays full width |

## 11. Motion

- The card appears without motion, as on B1: `(setup)` has no page-change preset.
- The listbox fades over `--dur-menu`; reduced motion: instant.
- The button spinner while creating; under reduced motion it holds still and the label carries the meaning.
- The full page load to B5 shows B5's own page-change preset. No list stagger.

## 12. Accessibility

- The form is labelled by the title. Each help line is tied to its field with `aria-describedby`; the mailbox field's help line includes the whole address, so a screen reader hears it. It is not a live region, to avoid a reading on every key.
- The time zone select is labelled "Time zone" and takes typeahead on the zone name.
- Errors: `aria-invalid` and `aria-describedby`; the first invalid field takes focus. The banner uses `role="alert"`; the button carries `aria-busy="true"` while creating, and a status region says "Creating the workspace".
- Keyboard order: the five fields, the button, Back or Cancel, Sign out, the footer. `--focus-ring` on each. AA in both themes; solid card under reduced transparency or solid surfaces.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The five fields show with their labels, placeholders and help lines from section 8 | "B3 shows the five fields with their help text" |
| 2 | The line under the title follows the organisation's type | "B3 explains workspaces for an MSP" |
| 3 | Time zone options read "Area/City · UTC±hh:mm" and start at the browser's zone | "B3 lists time zones with their offset and picks the browser's zone" |
| 4 | The mailbox help line shows the whole address as it is typed, in lowercase | "B3 previews the whole mailbox address" |
| 5 | Each rule in section 6 shows its message under its field | "B3 shows each field message under its field" |
| 6 | A 409 puts "That address is taken. Try another." under the mailbox field and keeps every value | "B3 keeps the typed values after the address is taken" |
| 7 | A 5xx shows the critical banner and keeps every value; a retry sends the same `Idempotency-Key` | "B3 keeps the typed values after a server error" and "B3 retries with the same idempotency key" |
| 8 | A 201 loads `/w/{id}/setup?created=1` with a full page load | Playwright: "B3 opens the new workspace's checklist after creating it" |
| 9 | With `from=workspaces` the step line is gone and Cancel opens I1 | Playwright: "B3 returns to Workspaces when opened from there" |
| 10 | Without `workspaces.manage`, A8 renders in place | Playwright: "B3 shows Access denied without workspaces.manage" |
| 11 | No serious or critical axe violation in both themes at 1440 and 390 | Playwright: "B3 passes accessibility checks in both themes" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "B3 at the test widths" |

**Open questions**

Approved by the user on 19 Nov 2026 (02 §12):

- Q1 · Mailbox address (P47): the admin picks the part before the @, the deployment fixes the domain, and the API refuses an address in use (409); 3 to 40 lowercase letters, digits, dots or hyphens, starting and ending with a letter or digit.
- Q2 · Region (P48): open text naming the part of the network the workspace covers; `data_region` comes from the deployment and the contract.
- Q5 · Defaults (P52): the browser's time zone, and the organisation's name as Operator name for an operator.

Settled by ADR 0010 (20 Nov 2026):

- **Q7 · ADR 0010 (07 §17 item 8):** the edge accepts every address on the hosted domain and the API resolves it; addresses carry a random part. A new address receives at once, so B5 needs no "setting up" state.

For a later step:

- **Q4:** `mailbox_domain` is fixed with the contract at step 2.5.

Settled in the group review (main thread, 19 Nov 2026):

- Q3: a Workspace name field of its own (inferred: `core.workspace.name` is required and the Inputs board draws the field).
- Q6: I1's link adds `?from=workspaces`; the I1 spec follows.
- Q8: the kit Select with typeahead in the MVP.

**Built in batch 3.2** (25 Nov 2026):

- Busy stays on until the checklist opens. Only `/problems/mailbox-address-taken` reads as a taken address. The draft may be half-filled and holds only what the person changed.
- The typed address against a random part is open: P181. The pattern's "a..b" and reserved names: P185.
