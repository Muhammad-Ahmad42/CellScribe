# O9 · Export

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O9 · Export [INV · O9] |
| Opened from | G2's secondary "Export PDF" [G2 §7]; E6's "PDF" in the report card [E6 §7]. Both pass the report ID, the format PDF and the look Light [02 · I10; G2 §9; E6 §9]. E6 and G2 download Excel at once and do not open O9 for it (settled, 02b §1) |
| URL state | None [06b · Overlays]. Closing returns to the page as it was; a reload closes it (inferred) |
| Release | MVP, no flag [INV · O9; 06b · O9] |
| Label | confirmed [INV · O9: "Excel or PDF, and light or dark for a PDF"]. The file read is the source's [04 §4]; its `format` parameter is **inferred**, as D1, E6 and G2 read it; the `theme` parameter is **inferred** from I10 and J12's `pdf_theme` [07b · 1] |
| Can see it | `reports.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4; 06b · O9] |
| Can act on it | Choose a format and a look, and download: `reports.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. O9 follows the Dialogs board's form dialog, "Reject with a reason": a title with a Mist line under it, a `fieldset` of radio rows, then the actions at the end [board dialogs-and-feedback; patterns · D4]. The look control is the Inputs board's SegmentedControl ("View" under Filters), the same control J12 uses for "PDF look" [board inputs; J12 §4].

- Boards: `reference/extracted/boards/dialogs-and-feedback.html` (form dialog, radio rows, banners, toasts); `inputs.html` (SegmentedControl); `glass.html` (dialog over the scrim).
- Screenshots: `reference/screenshots/dialogs-and-feedback--midnight.png`, `dialogs-and-feedback--daylight.png`; `inputs--midnight.png`; `glass--midnight.png`.
- Width: 460, the form dialog width [02 · DS2].

## 3. Purpose, entry points and exits

Download one report as an Excel workbook or a PDF, and pick light or dark for a PDF, without leaving the page [INV · O9; PLAN · Functionality map: "Excel and PDF, one sheet per KPI plus episodes, branded per operator"].

- **The files.** Excel and PDF are the two report formats (settled, 02 · S9). A PDF is light by default and dark on request (confirmed, 02 · I10). How each file looks is the delivery module's; O9 only asks for one [G2 §2].
- **Not O9.** F6's export of sent replies is its own CSV download (approved, P68), and J14's audit export is J14's (approved, P83). Neither opens O9 (inferred: the inventory opens O9 from G2 and E6 only).
- **Entry points.** G2 and E6, as above.
- **Exits.** A saved file; closing returns to the opener with focus on its trigger.

## 4. Layout

**Kind and size.** A modal Dialog on glass, centred over the plain scrim [05 §7; 02 · P41; 02 · DS2]: `glass rounded-lg p-6 gap-4 w-full max-w-dialog-form` (460), in the layer `fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`, as O5, O7 and O8 place theirs [05b].

1. **Head.** A row, space between, gap 12, aligned to the top: the title block (gap 4) with `h2` "Export the report" in `text-dialog-title` and the report's title under it in Mist 13/20 (`text-meta text-text-muted`); the small close IconButton (`x`), pulled into the corner with `-mt-1 -me-2` [board dialogs-and-feedback].
2. **Format.** A `fieldset`, legend "Format" in `text-label`, rows 6 apart, as the board's "Reason": two native radio rows (`Checkbox` in its radio form, P44), each at least 32 high (`min-h-control-sm`): "Excel", "PDF".
3. **PDF look.** Under the PDF row, indented to its label: the label "PDF look" over the SegmentedControl "Light" · "Dark". Shown only while PDF is chosen (inferred: a look applies to a PDF only [INV · O9]).
4. **Banner slot.** One Banner when a download fails (section 8).
5. **Actions.** `justify-end gap-2`: secondary "Cancel", primary "Download PDF" or "Download Excel" with the leading `download` icon.

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10]: `Dialog`, `Scrim`, `Field`, `Checkbox` (radio form), `SegmentedControl`, `Button` (primary, secondary), `IconButton` (small), `Banner` (critical, warning), `Toast`, `VisuallyHidden`. No new component.
- Icons, proposed for the step 2.2 mapping [05 §9]: `download`, `x`, `octagon-alert`, `triangle-alert`, `circle-check`.
- Code home: feature `reports`, which owns O9 [06 §2.2]. `components/export-dialog.tsx`, `export-format-fields.tsx`; `hooks/use-report-export.ts`. The reports service's `file` (G2's) gains the look, with `.mock.ts` and `.http.ts`; the report store gains a `downloadFile` action (inferred). One helper saves a file for E6, G2 and O9, all in `reports`: `lib/save-file.ts` (inferred). Copy namespace `reports` [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Report | `{ id, title, status }` | — | the head's line: "Daily KPI report · 17 Nov" | the opener's report store, already loaded: `GET /v1/workspaces/{ws}/reports/{reportId}` [04 §4] | `features/reports/mocks/reports.fixtures.ts` · `reportsFixtures.latestDaily` (G2's, E6's) |
| Format | enum `xlsx`, `pdf` | — | "Excel", "PDF" | the `format` parameter (**inferred**, as D1, E6 and G2) | the opener passes `pdf` |
| Look | enum `light`, `dark`; default `light` | — | "Light", "Dark" | the `theme` parameter (**inferred**; the values of J12's `pdf_theme` [07b · 1]; I10 sets the default) | the opener passes `light` |
| File | binary, `xlsx` or `pdf`, with its file name | bytes | a download | `GET /v1/workspaces/{ws}/reports/{reportId}/file?format=pdf&theme=dark` [04 §4]; the name from `Content-Disposition` (**inferred**) | `reportsFixtures.files`: the Excel and the light PDF of G2; a dark PDF joins it (**proposed**) |
| Session | capabilities | — | the gate | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager), `.engineerNoApprovals`, `.viewer` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`, `.notFound` |

- **How a download works** (inferred). The store action calls `reportsService.file(reportId, { format, theme })`, which asks Axios for a Blob; the component hands it to `lib/save-file.ts`, which saves it through an object URL and revokes the URL at once. Nothing is kept in browser storage [ADR 0004].
- **Mocks.** The mock service returns a small file made in the fixture for each format and look, so no media is downloaded [MP 4]. Scenarios: default; slow (the primary waits); error (503); no permission (403); rate limited (`problemFixtures.rateLimited`). Empty, partial and stale return the default.
- **Held and failed reports.** G2 and E6 disable "Export PDF" and "PDF" while a report is generating or after its build failed [G2 §7], so O9 never opens on a report without files. A report waiting for approval exports the file as it will be sent (inferred).
- No live event changes O9; a `report.ready` while it is open changes nothing in it (inferred).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Choose a format | A radio row; the arrow keys move between rows | Sets the format; "PDF look" shows with PDF and hides with Excel; the primary's label follows | `reports.read` | none | The primary reads "Download PDF" or "Download Excel" | — |
| Choose a look | A segment | Sets the look; the choice is kept while O9 stays open (inferred) | `reports.read` | none | The segment shows pressed | — |
| Download | The primary | Section 6; the primary shows its loading form, and the dialog's other controls wait; on success the file saves, the dialog closes and focus returns to the trigger | `reports.read` | none: nothing changes in CellScribe, though the download is audited as `report.downloaded` (P207) | Toast "PDF downloaded · Daily KPI report · 17 Nov" or "Excel downloaded · Daily KPI report · 17 Nov" (G2's form) | The banner of section 8; the dialog stays open with the choices kept |
| Cancel, Close | Secondary "Cancel", the close button, Escape, the scrim | Closes the dialog; a download still waiting is cancelled and nothing saves (inferred) | — | none: nothing typed is lost | Focus returns to "Export PDF" (G2) or "PDF" (E6) | — |
| Try again | The primary after a failure | Asks for the file again | `reports.read` | none | as Download | as Download |

A busy primary blocks a second request, so one click asks once [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, from G2 or E6 | PDF and Light passed | Title "Export the report". Line "Daily KPI report · 17 Nov". Legend "Format". Rows "Excel", "PDF" (checked). Label "PDF look"; segments "Light" (pressed), "Dark". Buttons "Cancel", "Download PDF". Close button named "Close" | default |
| Excel chosen | the Excel row | "PDF look" hidden; the primary reads "Download Excel" | default, then Excel |
| Preparing | the file is asked for | The primary in its loading form, still reading "Download PDF"; the status says "Preparing the PDF" or "Preparing the Excel file" | slow |
| Error | time-out, network or 5xx | Critical Banner: "Couldn't prepare the PDF. The request timed out. Nothing was lost." (or "the Excel file"; the cause line is 06 §9's shared rule). The primary is the retry | error |
| Rate limited | 429 | Warning Banner: "Too many requests. Try again in {seconds} seconds." The primary is disabled until then, with the same line as its reason | `problemFixtures.rateLimited` |
| Not found | 404 | Critical Banner: "This report no longer exists." The primary is disabled; "Cancel" closes | `problemFixtures.notFound` |
| No permission | 403 | Critical Banner: "You don't have access to download this report." The primary is disabled; `/v1/me` refreshes [06 §6.2] | no permission |
| Session ended | 401 | A6 replaces the page [06 §5] | the toolbar's "end the session" |
| Success | the file saved | The toast of section 7 on the opener | default |
| Not applicable | Loading, Empty, Partial data, Not enough data, Stale, Waiting for approval, Validation, Offline | O9 reads nothing on opening: the report is the opener's. Both controls always hold a value, so nothing can be invalid. A held report exports as above. Offline is the field app's [06 §9] | empty, partial and stale behave as default |

## 9. Overlays and emails

- O9 opens no overlay and sends no email.
- O14 can open over it at the root [C1 §4.3]. While O9 is open, O11 sits under the scrim, and the glass top bar keeps its fill without its blur (approved, P56).
- O4's help on G2 and E6 covers exporting [G2 §9]; O9 adds none.

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 460 wide, centred over the opener; the look segments at their own width |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; radio rows, segments and buttons get 44-high hit areas on coarse pointers [02 · DS5] |
| Phone, under 768 | The full width less 20 a side (350 at 390). The segments share the width. The actions each take the full width in DOM order, "Cancel" first and the primary last (**proposed**: the rule O6, O7 and O13 propose for dialogs) |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42).

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog and scrim | Open, close | Scale 0.98 to 1 with a fade, over the plain scrim, at `--dur-panel` | Fade |
| Radio rows, segments, buttons | Select, hover, press | Colour at `--dur-fast` | The same |
| PDF look | Format changes | Appears and goes at once: 05 §8 has no reveal preset | The same |
| Busy primary | Waiting for the file | Its icon spins (`animate-spinner`) | A still icon; the status says it |
| Toast | After the download | Slides in at `--dur-panel` | Fade |

## 12. Accessibility

- `role="dialog"` with `aria-modal="true"`, named by the `h2` and described by the report's title line. Radix traps focus, Escape closes, and focus returns to the trigger.
- On open, focus moves to the checked radio, "PDF" (inferred: the first control that matters).
- "Format" is a `fieldset` with its `legend`; the radios are native, so the arrow keys move between them. "PDF look" is a `role="group"` named "PDF look", each segment `aria-pressed` [05 §10].
- The busy primary has `aria-busy="true"`; one polite `role="status"` in the dialog says "Preparing the PDF" once. Banners for failures are `role="alert"`; the success toast is `role="status"`.
- Keyboard order: the close button, "Excel", "PDF", the look segments, "Cancel", the primary. `focus-visible:focus-ring` on each [05 §10].
- AA in Midnight and Daylight; the dialog turns solid under reduced transparency or solid surfaces (P43). At 320 wide nothing scrolls sideways.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | From G2's "Export PDF" and E6's "PDF", O9 opens with PDF checked and Light pressed, the report's title under the heading | Playwright: "O9 opens with PDF and Light from G2 and E6" |
| 2 | Choosing Excel hides "PDF look" and the primary reads "Download Excel"; choosing PDF shows it again with the last look | "O9 shows the PDF look only for a PDF" |
| 3 | "Download PDF" asks for `format=pdf` with the chosen `theme`; "Download Excel" asks for `format=xlsx` with no theme | "O9 asks for the file with the chosen format and look" |
| 4 | A finished download saves the file, closes O9, returns focus to the trigger and shows the toast | Playwright: "O9 downloads a dark PDF and returns focus" |
| 5 | While waiting, the primary is busy, a second click sends nothing, and the status says "Preparing the PDF" | "O9 asks once while the file is prepared" |
| 6 | A time-out, 429, 404 or 403 shows its banner, keeps the choices, and the primary follows section 8 | "O9 shows each download failure" |
| 7 | Cancel, Escape and the scrim close O9 with nothing saved, and a waiting request is cancelled | "O9 closes without downloading" |
| 8 | Focus is trapped while open; Escape closes; the radios answer the arrow keys | "O9 keeps focus inside the dialog" |
| 9 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; at 390 the actions stack in DOM order, the primary last | Playwright: "O9 at the test widths" |
| 10 | No serious or critical axe violation in both themes, with PDF and with Excel chosen | Playwright: "O9 passes accessibility checks in both themes" |

**For the user (02b §5):**

- None. The formats, the default look and the openers are settled (S9, I10; 02b §1).

**Settled by ADR 0010 (20 Nov 2026):**

- **O9-Q1 · ADR 0010:** (a); the API renders at once up to 50,000 rows or 200 PDF pages within 20 s, from the one stored structured report, and files are cached by report and look. Above that it answers 422 `export-too-large`. O9 shows, on that answer, the critical line "This report is too large to export at once. Choose a shorter period or fewer cells." (**proposed** copy) and keeps its choices.

**For a later step:**

- **O9-Q2 · Contract (step 2.5):** the `format` and `theme` parameters on `GET /reports/{reportId}/file`; the file name in `Content-Disposition`; the problem types for 404 and 403 on the file.
- **O9-Q3 · Security review (step 2.5):** whether a report download writes an audit event, as F6's export does under P68. Settled by P207 (batch 5.6): each download writes `report.downloaded` with the workspace, report, format and person, never the file.

**Built in batch 3.3** (26 Nov 2026):

- E6's "PDF" opens O9; D1's button downloads at once (P203). "Too large" leaves the primary enabled (P204).
- A refused download keeps its problem (type, trace, roles), read back from the Blob (security F1); the file name is checked against the format.
- Whether a download writes an audit event is P207.
