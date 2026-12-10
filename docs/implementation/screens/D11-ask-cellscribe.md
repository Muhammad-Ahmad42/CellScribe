# D11 · Ask CellScribe

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D11 · Ask CellScribe |
| Route | `/w/[workspaceId]/ask`, route group `(app)`, inside the app frame (C1) [06b · D11]. Query: `?issue=` sets the question's issue (**inferred**: D4's "Ask about this issue" must pass it [board D4]); `?figure=` opens O5 [06b · O5] |
| Release | V1, flag `ask` [06b · Flags]. With the flag off the route is Page not found (A9) and the rail item is hidden [06 §8]. A cited document needs `knowledge_base` (V1); a cited cell needs `web_workspace` (V1) |
| Label | confirmed [INV · D11; PLAN · Functionality map, Ask CellScribe; DID · Endpoints, Questions; Other flows]. Saved questions are left out [02 · N8] (Q1). The answer's shape, its confidence and how it streams are **inferred** (Q7, Q8) |
| Can see it | `questions.ask`: Engineer and Manager [07b · 4; DID · Endpoints] |
| Can act on it | Ask: `questions.ask`. Open a cited row: `questions.ask` for O5, and the capability of the page a row opens (D4 `issues.read`, D5 `cells.read`, D12 `knowledge.read`). Add the answer to a note: `notes.edit` (Engineer, Reviewer, Manager [07b · 4]) and `edit` in the note's `allowed_actions` [F3] |

## 2. Reference

Not designed. It follows "Review and compose · F5 Reply review" [patterns · F5]: board `reference/extracted/boards/f5-reply-review.html`, screenshots `reference/screenshots/f5-reply-review--midnight.png` and `reference/screenshots/f5-reply-review--daylight.png`.

- The main column holds the question box, then the answer drawn as F5's draft reply and D4's Note card: the accent border, the "Written by CellScribe" label, the text at 14/22 with checked figures, the number-check line, "Data used" and "Not checked" [board D4; board cards, Note].
- The side column holds F5's Release timeline (Timeline), here the answer's real steps, and F5's "Figures and their sources" (FigureSourceRow with SourceLinks): the facts table [patterns · F5; 05 §10.1; DID · Other flows].
- The question box is the Inputs board's long-text field with its counter [board inputs]. The Cards board's rule holds throughout: "Facts checked by code and sentences written by the model always look different" [board cards].

## 3. Purpose, entry points and exits

Answer an engineer's or manager's plain-language question about this workspace with tools that query the data, show the row behind each figure and how sure the answer is, and let them add the answer to an issue's note [INV · D11; PLAN · Ask CellScribe].

How an answer is made. The API does each step; the page shows it [07 §10]:
- The question becomes typed fields (cells, KPIs, days) [PLAN · Step by step, 4]. Tools that query the data run on those fields, never on the question's words; Ask uses read-only tools only (inferred: tools are read-only by default and any write needs a named approver [PLAN · Guardrails]): the nine read-only tools [ARCH · Tool catalogue] and, from V1, the knowledge base [04 · 4, Questions] (Q6).
- Code builds the facts packet and stores it with its hash [ARCH · Key decisions 10; DID · Lineage]. The model writes the sentences from those facts only. Code checks every figure against the facts; after two failed checks the fixed fallback sentence and the facts table are used. Code adds "Data used" and "Not checked", and "not enough data" replaces a guess [07 §10; ARCH · When things go wrong; PLAN · Step by step, 6; INV · E].
- Figures render from the facts, never from the model's text, so the two always look different on screen [INV · E].
- Nothing is saved as a question: answers clear on reload [02 · N8]. Facts packets and model calls stay for the audit trail; prompt and output text for 90 days [02 · N18].

**Entry points.** The rail's Ask CellScribe item [06b · Rail areas]; D4's "Ask about this issue", with `?issue=` [board D4; 06b · D11]; the address typed.

**Exits.** A figure or a source row opens O5 over the page; a cited issue opens D4; a cited cell opens D5; a cited document opens D12; after "Add to note", the toast's "Open the issue" opens D4.

**Frame.** Current rail area: Ask CellScribe.

## 4. Layout

Inside C1; main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header**, plain (as E7): the title and a Mist line [patterns · Page header]. No header action.
2. **Body:** a row that wraps, gap 20, aligned to the top [patterns · F5].
   - **Main column**, `flex: 2 1 600px`, a stack with gap 16:
     - **Question card**, padding 18 × 20, gap 12: the issue Chip when `?issue=` is set (removable); the Field "Your question" with a Textarea (min 96 high); a help row, the help at the start and the counter at the end [board inputs]; an actions row, a Mist hint with Kbd keys (fine pointers only), then "Ask" (primary) at the end.
     - **Answer card** for the current question, padding 18 × 20, gap 12, with the accent border [board D4 Note; board F5]:
       - Head: the question as the card heading, wrapping; at the end its status (Confidence, or a pill).
       - A Mist line with the time and the issue.
       - The label row "Written by CellScribe" with the pen icon [board D4].
       - The answer text (`text-prose`) with figures as FigureLink `note`.
       - The number-check line; "Data used" and "Not checked" (labels 12/16 Mist, text 13/20) [board D4]; a "Cited" row of links.
       - A hairline, then "Add to note" (secondary small).
     - Before the first question, an empty card in the answer's place (section 8).
     - **Earlier in this visit**, when there is more than one question: a card listing the earlier questions, newest first, each a row button with the question (truncated), its time and its status word.
   - **Side column** `aside`, `flex: 1 1 320px` [05b §7.3], a stack with gap 16, for the current answer:
     - **Steps**: a Timeline of the real steps.
     - **Figures and their sources**: one FigureSourceRow per fact.
     - Before the first question, one static card, "How answers work", with five RuleRows.

## 5. Components

- **Kit.** PageHeader, Card (accent), Field, Textarea, Kbd, Chip (removable), Button (primary, secondary small, tertiary), Link, Menu, FigureLink (`note`), FigureSourceRow, SourceLink, Timeline, Confidence, Pill (neutral, warning, outline), RuleRow, Banner (warning, critical; compact), `StaleBanner`, `PartialData`, `NotEnoughData`, EmptyState, ErrorState, Toast, Tooltip, Skeleton, `ActionButton`, `Gate`, VisuallyHidden [components; 05 §10, §10.1; 06 §8].
- No new component. With several notes, "Add to note" opens the kit's Menu, a short list of choices on a button, as the Select's list is. The inventory counts menus among overlays [INV · Sources, labels and counting rules, 3], so whether this one needs an overlay ID is part of Q3.
- **Code home.** Feature `ask` [06 §2.2]: `components/question-form.tsx`, `components/issue-context-chip.tsx`, `components/answer-card.tsx`, `components/answer-text.tsx` (text and figure segments), `components/answer-steps.tsx`, `components/answer-figures.tsx`, `components/add-to-note-button.tsx`, `components/earlier-questions.tsx`, `components/how-answers-work.tsx`; `services/questions-service.ts`, `services/issues-service.ts` and `services/notes-service.ts` (each `.mock.ts`, `.http.ts`; the feature reads the issue and writes the note through its own services, as features never import each other, P39); `store/ask-store.ts` in the workspace's store registry, holding this visit's questions in memory only [06 §6.3; ADR 0004]; `hooks/use-ask.ts`, `hooks/use-current-answer.ts`; `schemas/question.ts`. Copy in `ask`.

## 6. Data

Ask: `POST /v1/workspaces/{workspaceId}/questions` [DID · Endpoints, Questions], with an `Idempotency-Key` [DID · Conventions]; "the answer streams back with its facts and sources" [DID · Endpoints]. How it reaches the browser is Q8. The answer's fields below are **inferred** from the sources' concepts. Fixtures: `features/ask/mocks/questions.fixtures.ts`; the default answer `answerIssueNr0412` takes the export's D4 note, facts and sources [board D4].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Question | string, 1 to 500 characters (**proposed**, Q5) | characters | the box; the answer card's heading | request `text` | `answerIssueNr0412`: "Why did NR_0412_2 drop on 17 Nov?", after the plan's "why did LHR_123 drop yesterday?" [PLAN · Functionality map] |
| Issue in context | uuid; `{ cell.name, kpi.name, day }` | — | chip "About NR_0412_2 · PSCell change success · 17 Nov" | request `issue_id` (**inferred**); label from `GET /v1/workspaces/{workspaceId}/issues/{issueId}` [DID · Endpoints, Worklist] | `features/ask/mocks/issues.fixtures.ts` · `issueNr0412` [DID · Examples] |
| Status | enum `running`, `answered`, `not_enough_data`, `facts_only`, `failed` | — | the head's status (section 8) | answer `status` | one fixture per status |
| Asked at | RFC 3339, UTC | — | "Asked 09:12 Asia/Riyadh" | answer `asked_at` | `answerIssueNr0412` |
| Understood as | `{ cells[], kpis[], days[] }` | — | the first step's line "NR_0412_2 · PSCell change success · 17 Nov" | answer `understood` [PLAN · Step by step, 4] | `answerIssueNr0412` |
| Steps | array `{ kind, tool, label, detail, rows, state }`; kind `understood`, `tool`, `writing`, `checking`; state `done`, `current`, `to_do` | rows | the Timeline (section 8) | answer `steps` [INV · D11, "answered by tools"] | `answerIssueNr0412`: `explain_cell`, `kpi_trend` (4 to 17 Nov [board D4]), `neighbour_check` (ring R-12), `what_changed` (the alarm log) |
| Answer text | array of segments: `{ text }` or `{ fact_id }` | — | `text-prose`; a figure segment renders its fact's value and unit as a FigureLink | answer `segments` | `answerIssueNr0412`: D4's note text with its five figures [board D4] |
| Facts | array `{ id, label, value, unit, cell, period, source { file, row, rows, load_id } }` | the fact's | "PSCell change success, 17 Nov · 51.5%", then SourceLinks "kpi_daily_17nov.csv · row 14,220"; tabular | answer `facts` [ARCH · Key decisions 10] | 51.5% ("KPI_NR_17Nov.xlsx · load 019a8c3e" [board cards]); the 74.5% normal is built over its 28 days, not from one day's file, so its fact names the period, not a file row (1C, overlays); 90.2% (row 14,220); 01:14 ("alarms_17nov.csv · row 233"); 22 cells ("kpi_daily_17nov.csv · 22 rows") [board D4] |
| Number check | `{ matched, total }` | figures | "5 of 5 figures match the source rows" [board D4] | answer `number_check` (as `ai.number_check` [04b · ai]) | `answerIssueNr0412` (5 of 5) |
| Data used, not checked | strings written by code | — | the two lines [board D4] | answer `data_used`, `not_checked` [PLAN · Step by step, 6] | "Daily KPI file, 17 Nov · alarm log, 17 Nov · this cell's 8-week normal"; "Transport counters from the backhaul team; they were not in today's files" [board D4] |
| Confidence | `{ level, value, basis }`; level from the API | % | "High · 82%" with the meter [02 · I9]; the basis as a Mist line | answer `confidence` (Q7) | `answerIssueNr0412` (0.82, the export's leading cause [board D4]; the link to the cause is **proposed**) |
| Not enough data | `{ reason }` | — | the `NotEnoughData` line | answer `not_enough_data` | `answerNotEnoughData`: "The files hold daily data only, so CellScribe cannot confirm an evening pattern." [PLAN · Worked examples] |
| Facts only | `{ reason }`, `number_check` or `model_unavailable` | — | the held-back banner | answer `facts_only` [ARCH · When things go wrong] | `answerFactsOnly` |
| Citations | array `{ kind, id, label, note }`; kind `issue`, `cell`, `document`; note `{ id, version, allowed_actions, reason }` for an issue | — | the "Cited" links; the notes "Add to note" may target | answer `citations` [DID · Other flows, "links to the cells and issues behind it"] | `answerIssueNr0412` (the issue, with `features/ask/mocks/notes.fixtures.ts` · `noteNr0412Editable`; the cell NR_0412_2); `noteNr0412Sent` (no edit) |
| Stale, partial marks | `{ last_arrived_at }`; `{ missing }` | — | the banners in the card | answer `stale`, `partial` [06 §6.4; 02 · N17] | `answerStale`; `answerPartial` |
| Workspace name, time zone | string; IANA zone | — | the header line; every time | `GET /v1/me` → `workspaces[].name`, `.time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` (North region, "Asia/Riyadh", as B5); `meFixtures.manager` |

**Write.** Add to note: `PATCH /v1/workspaces/{workspaceId}/notes/{noteId}` [DID · Endpoints, Reports and notes] with `If-Match` [DID · Conventions] and the body `{ add_answer: questionId }` (**inferred**, Q9). Fixtures `noteAddAnswerDone`, `noteAddAnswerConflict` (412).

Scenarios [06 §7, §13]: default, the empty page, where asking returns `answerIssueNr0412`; slow (the steps arrive one by one, scripted through the mock event source [06 §6.5]); error (503 on the question); partial `answerPartial`; no permission (403). Feature scenarios: `answerNotEnoughData`, `answerFactsOnly`, `answerUnknownCell` (422: "No cell called LHR_123 in this workspace.", as the source's problem example [DID · Examples]), `answerStale`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Ask | Primary "Ask", or Ctrl Enter (Cmd Enter on a Mac) in the box | Zod checks the text; `POST /questions` with an `Idempotency-Key` and the issue; the answer card appears at once and fills as the steps and checked sentences arrive; the previous answer moves to "Earlier in this visit"; the box empties and its draft clears | `questions.ask` | none: it reads data and sends nothing | The answer; the live region says "Answer ready" | Messages under the field (Zod, or the 422's `detail`), the text kept; a failed answer: the card's error state with "Retry"; 429: alert toast with the wait |
| Remove the issue | The chip's remove button | Clears `?issue=`; the next question has no issue | anyone who can see it | none | The chip goes; focus moves to the box | — |
| Open a cited row: a figure | A FigureLink in the text, or a SourceLink in "Figures and their sources" | Opens O5 with `?figure=<factId>` [06b · O5] | `questions.ask` | none | O5 opens over the page | O5's own states |
| Open a cited row: an issue, a cell, a document | A link in the "Cited" row | Opens D4; D5; D12 at that document (Q12) | `issues.read`; `cells.read` with `web_workspace`; `knowledge.read` with `knowledge_base` | none | The page opens | Plain text with the flag off; disabled with its reason without the capability |
| Add the answer to a note | Secondary small "Add to note". One candidate note: it acts at once, its target named in the tooltip. Several: it opens a Menu "Add to the note of", the issue in context first, then the issues the answer cites (Q3) | `PATCH /notes/{id}` with `If-Match`; the note gets a new version with the answer's checked sentences and facts, and returns to review as D4 shows it (Q9) | `notes.edit`, and `edit` in that note's `allowed_actions` | none: earlier versions of a note are kept [DID · Rules the model enforces] | Toast "Added to the note · {cellName}" with "Open the issue" (D4); the card's line "Added to the note of {cellName} at {time}" | Alert toast "Couldn't add to the note" with "Retry"; 412: the card's conflict banner (section 8) |
| Show an earlier answer | A row in "Earlier in this visit" | It becomes the current answer; the side column follows it | anyone | none | The answer shows; focus moves to its heading | — |
| Retry | "Retry" in a failed answer | Sends the question again, with a new key | `questions.ask` | none | The answer fills | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default, no question yet | first load (default and empty scenarios) | Title "Ask CellScribe". Line "Questions about {workspaceName}, answered from its data. Every figure links to the row it came from." Label "Your question"; placeholder "For example, why did NR_0412_2 drop on 17 Nov?"; help "Answers clear when you reload the page."; counter "{n} of 500 characters"; hint "{Ctrl} {Enter} to ask"; button "Ask". In the answer's place, the Cards board's form [02 · P12]: "No questions yet" · "Ask about a cell, a KPI, an issue or a day. CellScribe answers from this workspace's data." (no button: the box above is the action). Side card "How answers work": "Figures" · "Computed by code from the rows"; "Sentences" · "Written by the model from those figures"; "Every number" · "Checked before you see it"; "Missing data" · "Not enough data, never a guess"; "Answers" · "Cleared when you reload" |
| Issue in context | `?issue=` set | Chip "About {cellName} · {kpiName} · {day}"; its remove button "Remove the issue from the question". The chip's label loads as a small skeleton |
| Answering | `status` running (slow scenario) | Neutral pill "Answering" in the head; Mist "Asked {time} {zone}"; until the first checked sentence: "CellScribe is looking up the data." Steps, each with its state: "Understood the question" · "{cells} · {kpis} · {days}"; tool steps "Explained the cell", "Read the KPI trend", "Checked the neighbours", "Looked for changes and alarms", "Ranked the worst cells", "Checked data health", "Checked alarms and outages", "Searched the knowledge base", each with "{rows} rows" (**proposed** labels, Q5); "Wrote the answer"; "Checked every number" · "{matched} of {total} match". "Ask" is disabled with the reason "Wait for this answer first." |
| Answered | `status` answered (default scenario, after asking) | Head: "How sure" (VisuallyHidden) with "{level} · {value}%"; Mist basis line from the API. Label "Written by CellScribe". The text. "**Number check:** {matched} of {total} figures match the source rows". "Data used" · {text}; "Not checked" · {text}. "Cited": links "Issue · {cellName} · {kpiName} · {day}", "{cellName}", "{documentTitle}". Button "Add to note". Side: "Steps"; "Figures and their sources" |
| Not enough data | `status` not_enough_data (`answerNotEnoughData`) | Outline pill "Not enough data" in the head, no confidence. `NotEnoughData` line: the API's reason, such as "The files hold daily data only, so CellScribe cannot confirm an evening pattern." Any checked sentences show above it |
| Facts only | `status` facts_only (`answerFactsOnly`) | Warning pill "Held back". Compact warning banner: "**Answer held back.** Two attempts did not pass the number check, so only the facts are shown." or "**Answer held back.** The model did not answer in time, so only the facts are shown." (the fixed fallback, **proposed** copy, Q5). No model text. The facts stay in the side column. "Add to note" is disabled: "Only a checked answer can go into a note." |
| Stale | `stale` set (`answerStale`) | `StaleBanner` in the card: "**Stale data.** This answer uses data that last arrived {day} · {time} {zone}." [05 §11] |
| Partial data | `partial` set (partial scenario) | `PartialData` in the card: "**Some data is missing.** {missing}. This answer may change when it arrives." |
| Validation | empty, too long, or a 422 | Under the field: "Type a question first."; "Keep the question to 500 characters."; or the API's `detail`, such as "No cell called LHR_123 in this workspace." The text is kept |
| Error | the question fails: 5xx, time-out or network (error scenario) | In the answer card: critical icon and "Couldn't answer this question" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" when there is one · "Retry" |
| AI budget used up | the API refuses with its budget problem (Q10) | Critical banner in the question card: "**Questions are paused.** This workspace's AI budget for today is used up; your workspace admin has been told." (**proposed**) [07 §10] |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." The text stays in the box |
| Add to note | per answer | No candidate: disabled, "This answer cites no issue with a note." A note the API will not let you change: disabled with the API's reason, such as "This note went out in the 17 Nov report." 412: compact warning banner in the card "The note changed since this answer was written. Try again to add it to the latest version." with "Try again" |
| Figure gone | `?figure=` names a fact no longer held, after a reload | O5 is not opened and `figure` leaves the address |
| No permission | no `questions.ask`, or 403 (no-permission scenario) | Access denied (A8) in place. Without `notes.edit`, "Add to note" is disabled with the reason from `required_roles`, such as "Engineers, reviewers and managers edit notes" |
| Success | added to a note | The toast and the card's line (section 7) |

Waiting for approval and Offline do not apply here: the note's review shows on D4, and the web app has no offline state [06 §9].

## 9. Overlays and emails

- **O5 Figure source** opens from a figure or a source row, with `?figure=` [06b · O5]. D11 joins its openers: the inventory lists D4, E6, F5 and G2 [INV · O5], and "open a cited row" needs a place that shows the row (inferred; Q11). On close, focus returns to the figure that opened it and `figure` leaves the address.
- The kit's Menu for "Add to note" with several notes; Escape closes it and returns focus to the button.
- O14 Session ending at the root keeps the typed question as a draft (P35); the frame's O1 to O4 (C1) [06 §4]. O4's help for this page: "Ask in plain words. CellScribe looks up the data with its tools, writes the answer from the facts it found and checks every number. Answers are not saved."
- No email.
- Live updates: the steps and the answer arrive with the question's own answer (Q8). The workspace event stream carries no content [0007 · B7].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The main and side columns side by side (they need 940); the question card at the top of the main column, not sticky |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the side column wraps under the main column: Steps and Figures follow the answer, before "Earlier in this visit" |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The box uses `text-body-mobile` (16/24) so phones do not zoom [05 §4.1]. "Ask" is full width under the box; the key hint is hidden on coarse pointers. The answer card is full width; Steps, then Figures, then "Earlier in this visit" follow it. The "Add to note" Menu opens under its button, as wide as the card |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- **Streaming.** The source streams the answer [DID · Endpoints]. Each step and each checked sentence appears as it arrives, with no animation and no typing effect, so nothing loops; reduced motion: the same. A Timeline dot changes colour at `--dur-fast`; reduced motion: instantly.
- The "Ask" button's icon spins while the request is sent (the spinner, one of the loops of 05 §8); reduced motion: still.
- A new answer, and an answer moving to the earlier list, change without motion; no list stagger [02 · P42]. The Menu fades over `--dur-menu`; reduced motion: instantly. Toasts slide over `--dur-panel`; reduced motion: fade. O5 opens with its own preset.

## 12. Accessibility

- `main` holds an `h1` "Ask CellScribe". The question card is a `form` named "Ask a question"; the counter is linked to the box with `aria-describedby` and is not live; a message under the field is announced with `role="alert"` when the form is sent.
- The answer card is an `article` labelled by its question, with `aria-busy="true"` while it fills. One polite live region announces "Answer ready", "Answer held back" or "Not enough data to answer" once; sentences are not announced one by one. Focus stays in the box after "Ask", so another question can follow.
- Each figure is a button named by its fact, such as "51.5%, PSCell change success on NR_0412_2, 17 Nov. Open its source." The model's text and the code's figures differ in more than colour: figures carry the underline and a name [MP 6.11].
- The Timeline is an ordered list; each step's state is a word in VisuallyHidden text ("done", "in progress", "to do"). Confidence reads "How sure: High, 82 percent".
- Keyboard: Ctrl Enter or Cmd Enter sends; the Menu opens with Enter, Space or the Down arrow and closes with Escape; the earlier rows are buttons in a list.
- `--focus-ring` on every control; AA in Midnight and Daylight; the accent border is decorative; the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `ask` off the route is A9; without `questions.ask` it is A8 | "D11 is not found with the flag off and denied without the capability" |
| 2 | Ask posts once with an idempotency key; the real steps show as they come; text appears only as checked sentences | "D11 shows the real steps while it answers" |
| 3 | Every figure renders from a fact and opens O5 with `?figure=`; each fact lists its source rows | "D11 links every figure to its source row" |
| 4 | Confidence shows as a word with its percentage; not enough data shows the outline pill and the reason, and no confidence | "D11 says how sure the answer is" |
| 5 | After two failed checks the card shows the held-back banner, no model text, and keeps the facts | "D11 holds back an answer whose numbers fail the check" |
| 6 | `?issue=` shows the chip and sends the issue; removing it clears the parameter | "D11 asks about the issue it was opened from" |
| 7 | "Add to note" acts on one note or opens the Menu for several, patches with `If-Match`, and shows the toast with "Open the issue"; it is disabled with a reason when no note may be edited | Playwright: "D11 adds an answer to an issue's note" |
| 8 | Empty, too long and 422 questions show their message under the field and keep the text | "D11 keeps the question when it cannot be asked" |
| 9 | A failed answer shows the error copy and "Retry"; a 429 shows the toast | "D11 shows a failed answer and retries" |
| 10 | A reload shows the empty page: no answer is kept | "D11 does not keep answers after a reload" |
| 11 | This visit's answers survive a move to D4 and back, and an earlier one can be shown again | Playwright: "D11 keeps this visit's answers across pages" |
| 12 | Under 768 the box is 16 px, "Ask" is full width, and the side cards follow the answer | Playwright: "D11 lays out the answer on a phone" |
| 13 | No serious or critical axe violation in both themes at 1440, 1024 and 390, while answering and after | Playwright: "D11 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · Saved questions and sharing.** N8 leaves saved questions out; the database design's flow ends "save or share" [DID · Other flows], and a share needs a saved answer. Recommendation: leave both out in V1; answers clear on reload.
- **Q2 · One question at a time.** Options: (a) each question stands alone, with only the issue in context; (b) a conversation that carries the earlier questions. Recommendation: (a): the extractor works on one question's fields, and no source carries context across questions.
- **Q3 · Which note.** Options: (a) only the issue Ask was opened from; (b) that issue or any issue the answer cites, from a menu, which the inventory's counting rule may count as an overlay. Recommendation: (b), as the kit's Menu with no overlay ID of its own.
- **Q4 · The answer's form.** Options: (a) checked sentences, as a note; (b) the earlier deck's answer card, WHEN · WHY · UNUSUAL · ACTION [PLAN · Where CellScribe stands today]. Recommendation: (a), with (b) worth trying for "why" questions in the pilot.
- **Q5 · Values and rules (proposed).** 500 characters, as the Inputs board's counter; one question at a time; the held-back copy; the step labels; a held-back answer cannot go into a note. Recommendation: accept.
- **Q6 (architect) · Tools and budget.** Recommendation: the nine read-only tools and the knowledge-base search, never a write tool [PLAN · Guardrails]; the agent's budgets per question (12 tool calls, 30,000 and 4,000 tokens, 10 minutes [07 §10]).
- **Q7 (architect) · The answer's confidence.** The inventory asks "how sure the answer is" [INV · D11]; no source says how. Recommendation: computed by code from the facts the answer rests on, such as the leading cause's probability; never the model's own rating [ARCH · Key decisions 10].
- **Q8 (architect) · Streaming and the number check.** The answer "streams back" [DID · Endpoints], the checker clears every sentence before it leaves [ARCH · Summary], and events carry no content [0007 · B7]. Options: (a) the POST streams checked sentences through a route that does not buffer, like the event forwarder [B7]; (b) 202 with a question ID, progress on the event stream, then a read of the checked answer, as long work does [DID · Conventions]. Recommendation: (b): no new streaming path, and nothing reaches the screen before its check; the steps still show live. The page renders either.
- **Q9 (architect) · An answer into a note.** The note's facts packet must take in the answer's facts so its number check still holds [DID · Lineage]; the body of `PATCH /notes/{id}`, and whether the note returns to review [02 · P3].
- **Q10 (architect) · Budget hold.** The problem type the API returns when the AI budget holds questions [07 §10], so the page can say so.

**For a later step:**

- **Q11 · O5.** The O5 spec reads a fact from an answer's packet (06 Q20). 06b now lists D11 among O5's openers.
- **Q12 · Links in and out.** The D4 spec passes `?issue=` and hides "Ask about this issue" with `ask` off; the D12 spec fixes the parameter that opens one document. 06b now lists `?issue=` for D11.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
