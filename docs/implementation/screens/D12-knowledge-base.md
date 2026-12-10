# D12 · Knowledge base

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D12 · Knowledge base |
| Route | `/w/[workspaceId]/knowledge-base`, route group `(app)`, inside the app frame (C1) [06b · D12] |
| Release | V1, flag `knowledge_base` [06b · Flags]. With the flag off the route is Page not found (A9) and the rail item is hidden [06 §8] |
| Label | confirmed [INV · D12; PLAN · Functionality map]. The table, the search results, the add form and every endpoint are **inferred** (no endpoint is named for the knowledge base [04 · 9.3]) |
| Can see it | `knowledge.read`: Readers [07b · 4] |
| Can act on it | Search and open a citation: anyone who can see it (opening a note needs `issues.read`). Add a document: `knowledge.manage`, Workspace admin by default [07b · 4] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7]: board `reference/extracted/boards/e7-approvals.html`, screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`. The search field follows the Inputs board [board inputs]; the add form is a Card of fields from the same board; rows become cards on phones as the Tables board draws them [board tables]. Pills and the empty, error and loading forms follow the Cards board [02 · P12].

## 3. Purpose, entry points and exits

Show the documents CellScribe searches when it writes a note, let people search them and add one, and show where each was cited [INV · D12; PLAN · Functionality map].

- The documents are the client's procedures (SOPs), vendor parameter guides and past ticket resolutions; the agent cites them in each note [PLAN · Functionality map]. Retrieval uses pgvector inside PostgreSQL [ARCH · Stores]; a document is an `ai.kb_document` row and its retrieval chunks are `ai.kb_chunk` rows [04b]. The database design's wording for the third kind is "past reports"; see the problem list (Q1).
- **Entry points.** The rail's Knowledge base item [06b · D12]; a note's citation in D4 (Q5); the address typed, with `?q=`.
- **Exits.** A citation opens the note it appears in, D4 [06b · D4]. "Ask CellScribe" (D11) uses the same documents and is its own page [06b · D11].

## 4. Layout

Inside the app frame (C1); main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header**, plain (as E7): the title and a Mist line; "Add a document" (primary) at the end [patterns · Page header].
2. **Search row**: a search field (`?q=`), a kind filter (segmented: All, Procedures, Vendor guides, Past resolutions; `?kind=`), and a Mist "{count} documents".
3. **Add panel** (only while open): a Card above the table, padding 18 × 20, gap 14, with the fields of section 6 and "Add document" (primary) and "Cancel" (tertiary).
4. **Documents table** in a card frame (`overflow-hidden`). Columns: Document (title, kind pill), Added, Cited in, and an action column. While a search is active the Document cell adds the best-matching passage as a Mist two-line excerpt. Sorted by Added, newest first, or by match when a search is active. A footer row with "Show more" when another page exists.
5. **Citation list**: a row opens in place to the places it was cited: the issue (cell name and day), the note's first words, and "Open note".

## 5. Components

- Kit: PageHeader, Card, Table, Input (search), SegmentedControl, Field, Select, Button (primary, secondary, tertiary), Pill (neutral, outline, warning), Tooltip, Banner, Toast, Skeleton, LoadingState, EmptyState, ErrorState, `ActionButton`, `Gate` [06 §8; components].
- The file picker follows the Upload files page E3's drop area if the kit has one; otherwise a native file input styled as a secondary Button. No new component is proposed; Q3 asks whether the add form is an overlay.
- Code home: feature `knowledge` [06b · D12]: `components/document-table.tsx`, `components/citation-list.tsx`, `components/add-document-panel.tsx`, `services/knowledge-service.ts` (`.mock.ts`, `.http.ts`), `store/knowledge-store.ts` in the workspace's store registry, `hooks/use-knowledge-documents.ts`, `schemas/add-document.ts`. Copy in `knowledge`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Title | string | — | 500; truncated with a tooltip, wraps anywhere on phones | `GET /v1/workspaces/{workspaceId}/knowledge/documents` → `data[].title` (**inferred**) | `features/knowledge/mocks/documents.fixtures.ts` · `documentsSample` |
| Kind | enum `procedure`, `vendor_guide`, `past_resolution` | — | pill: "Procedure", "Vendor guide", "Past resolution" | the same, `data[].kind` (**inferred**; Q1) | `documentsSample` |
| Added by, added at | display name; RFC 3339, UTC | — | "Added by {name} on 18 Nov 2026" in the workspace zone | the same, `data[].added_by`, `data[].added_at` | `documentsSample` |
| Cited count | integer | notes | "Cited in {n} notes", ICU plural; real zero allowed | the same, `data[].cited_count` | `documentsSample`; `documentsNeverCited` |
| Match passage | string | — | the best-matching passage, two lines; shown only with `q` | the same with `?q=`, `data[].passage` | `documentsSearchResult` |
| Index state | enum `ready`, `indexing`, `failed` | — | pill: neutral "Indexing", warning "Couldn't read it"; none when ready | the same, `data[].index_state` (**inferred**: a document cannot be searched until read) | `documentsSample`; `documentsIndexing` |
| Citations | array: issue id, cell name, day, note excerpt | — | cell name as D4 ("NR_0412_2"); day "17 Nov 2026" | `GET /v1/workspaces/{workspaceId}/knowledge/documents/{documentId}/citations` (**inferred**) | `citationsSample` |
| Next cursor | string or null | — | shows "Show more"; 50 a page [DID · Conventions] | `next_cursor` | `documentsLong` (60 rows, faker on a fixed seed) |
| Workspace time zone | IANA zone | — | named in the Mist line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` |
| Add form: title, kind, file | string; enum; file | — | validation in section 8 (accepted types and size: Q2) | `POST /v1/workspaces/{workspaceId}/knowledge/documents` (**inferred**) | `documentsSample` (mock write adds a row, in memory) |

Scenarios: default `documentsSample`, empty `documentsEmpty`, partial `documentsIndexing`, slow, error (503), no permission (403), search with no match `documentsNoMatch`. Stale and Not enough data do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Search | Typing in the field; debounced; Enter | Sets `?q=`; the table shows matches, ranked, with passages | `knowledge.read` | none | The count line updates; the live region says "{count} documents match" | Inline "Couldn't search." with "Retry" |
| Filter by kind | A segment | Sets `?kind=` | as viewing | none | The table narrows | none |
| Open a citation | Row press, then "Open note" | Opens D4 for the issue, with `?note=` for the note (Q5) | `issues.read` | none | D4 opens | Disabled with its reason when `issues.read` is missing |
| Add a document | Primary "Add a document" opens the panel; "Add document" sends it | `POST …/knowledge/documents`; the row appears first with "Indexing" | `knowledge.manage` | none: it is reversible only by an admin (Q4) | Toast "Document added · {title}"; the row shows "Indexing" | Alert toast "Couldn't add the document" with "Retry"; field errors under the fields |
| Show more | Tertiary small "Show more" | Loads the next page | as viewing | none | Rows added; focus stays on the button | Inline "Couldn't load more documents." with "Retry" |

Without `knowledge.manage`, "Add a document" is shown disabled with its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | documents loaded | Title "Knowledge base". Line "The procedures, vendor guides and past resolutions CellScribe cites in notes." Button "Add a document". Search label "Search the knowledge base", placeholder "Search by topic or parameter". Caption: "Documents in the knowledge base". Headers "Document", "Added", "Cited in". Kind pills "Procedure", "Vendor guide", "Past resolution". Row action "See where it was cited" |
| Loading | first load (slow scenario) | The line and five table rows in skeleton, 56 high; `aria-busy="true"` |
| Empty | no document yet (empty scenario) | In the table card: "No documents yet" · "Add your procedures and vendor guides so notes can cite them." · small secondary "Add a document" (shown disabled with its reason without `knowledge.manage`) |
| Empty search | a search with no match | "Nothing matches “{q}”" · "Try other words, or add a document that covers it." · "Clear search" |
| Never cited | `cited_count` 0 | "Not cited yet" in Mist (a true zero) |
| Indexing | `index_state` indexing (partial scenario) | Pill "Indexing". Banner above the table: "**Some documents are still being read.** They appear in search results when ready." |
| Index failed | `index_state` failed | Warning pill "Couldn't read it"; tooltip "Add the document again, or check its format." |
| Validation | the add form | Title: "Enter a title." Kind: "Choose a kind." File: "Choose a file." Too large or wrong type: "This file type isn't supported." or "This file is too large." (limits: Q2). Input is kept |
| Error | the list fails | In the table card: critical icon and "Couldn't load the documents" · the shared cause line and "Nothing was lost." (06 §9) · "Retry" |
| Error, citations | one row's citations fail | In the row: "Couldn't load where it was cited" · cause line · "Nothing was lost." · "Retry" |
| No permission | no `knowledge.read`, or 403 | Access denied (A8) in place. A viewer without `knowledge.manage` sees the page with "Add a document" disabled |
| Success | a document added | The toast, then the new row first with "Indexing" |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Offline and Stale do not apply: nothing here is approved, and no figure ages.

## 9. Overlays and emails

- O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4]. O4's help for this page: "CellScribe searches these documents when it writes a note, and cites the ones it used."
- No overlay is named for this page; the add form is an inline panel (Q3). No email.
- The panel keeps unsaved input on navigation, with the unsaved-changes guard [06 §10].
- Live updates: the store reloads on mount; a document's index state refreshes when the events store reports it [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Search, kind filter and count on one row; the table with all columns; the add panel in two columns of fields |
| Laptop, 1024 to 1279 | The icon rail; the "Added" column folds under the title; the panel in one column |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; "Cited in" folds under the title; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Rows become cards [board tables]: title and kind pill, passage, "Added by…", "Cited in {n} notes", then "See where it was cited". "Add a document" sits under the line at full width. The search and the filter stack; the filter scrolls sideways |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- The add panel and a row's citation list open with a height and fade change over `--dur-menu`; reduced motion: they appear without movement. Toasts slide over `--dur-panel`; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Knowledge base". The search field is a `role="search"` landmark with a visible label. The table has a caption; a row's disclosure has `aria-expanded`. The count and the "Indexing" refresh are announced in a `role="status"` region; a failed add is `role="alert"`.
- Keyboard order: "Add a document", the search, the filter, the table's rows and their buttons, "Show more". The panel takes focus on its first field when it opens and returns focus to "Add a document" when it closes. Field errors are linked with `aria-describedby`.
- Kind and index state are word plus icon, never colour alone [MP 6.11]. `--focus-ring` on every control; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `knowledge_base` off the route is A9 and the rail item is hidden | "D12 is not found with the flag off" |
| 2 | The table lists documents with kind, added by and date, and cited count | "D12 lists the documents" |
| 3 | Typing a query sets `?q=` and shows ranked results with passages | "D12 searches through the address" |
| 4 | A row opens its citations; "Open note" opens D4 | Playwright: "D12 opens a citation" |
| 5 | Without `knowledge.manage` the add action is disabled, focusable, with a reason | "D12 explains the disabled add action" |
| 6 | Adding a document validates, posts and shows the new row as Indexing | "D12 adds a document" |
| 7 | A real zero shows "Not cited yet"; a missing value is a dash with a reason | "D12 tells zero from missing" |
| 8 | Error, empty, no-match and no-permission states show their copy | "D12 shows its states" |
| 9 | Rows become cards under 768 | Playwright: "D12 shows cards on a phone" |
| 10 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D12 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q2 · What can be added.** The sources do not say the file types, the size limit, or whether text can be pasted. Options: (a) PDF, Word and plain text files, up to a limit set at step 2.5; (b) also pasted text. Recommendation: (a).
- **Q5 (architect) · Citations.** How a note records which passage it cited, and the link to the note in D4 (`?note=`), are not in the sources. The endpoints above are **inferred** and fixed with the contract at step 2.5.

**For a later step:**

- **Q6 · Rail area.** The rail group is "Ask and knowledge" with D11 [INV]. The current area is Knowledge base; confirmed in the frame spec.
- **Q7 · Search copy.** Whether results show a match score is not decided; the page shows none.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q1 · The third kind of document.** "Past ticket resolutions": the inventory and the Product plan outrank the database design.
- **Q3 · The add form.** An inline panel, so no overlay joins the inventory's list.
- **Q4 · Removing a document.** No removal in V1; the inventory lists none.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
