# J10 · Email agent settings

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J10 · Email agent settings [INV · J10] |
| Route | `/w/[workspaceId]/settings/email-agent`, route group `(app)`, inside the app frame (C1) with Settings current; the settings menu's "Workspace" group with this entry current [06b · J10; C1 §4.4]. Query: `?tab=approvers` or `?tab=senders`; absent, the Agent tab (**proposed**: 06b names no parameter, J10-Q6) |
| Release | MVP (no flag). Later parts: the level "Act with approval" (V1), shown with `external_sends` (**proposed**, J10-Q6); approver rows for external replies (`external_sends`), compliance packs (`compliance_packs`) and P1 tickets (`p1_tickets`) in V1, change drafts (`change_proposals`) in V2 [06b · Flags; 07b · 4] |
| Label | confirmed [INV · J10]. Approvers per item type [02 · N3], the reviewer-first switch [N1], complaint approvers [P40] and the care agents who take complaints [P67] are approved. No source endpoint exists [04 §9.3]: the endpoints and most fields are **inferred**; the default values are approved, P79 (J10-Q1); which release rules can change is approved, P79 (J10-Q2) |
| Can see it | `agent_settings.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. A care agent or a field engineer gets A8 |
| Can act on it | Agent tab, and Senders and attachments: `agent_settings.manage` (WA); intake checks it for its two tables [07b · 4; INV · J10]. Approvers tab: `approvers.manage` (WA) [07b · 4; N3]; the care agents who take complaints use the same capability (inferred: P67 names none). Open quarantine: `quarantine.read`. Open the audit log: `audit.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design]:
- `reference/extracted/boards/inputs.html`: Field with help and error lines, Select, Switch, and radio rows in `cs-check` (the "Daily report" group).
- `reference/extracted/boards/cards.html`: Card, Banner, RuleRow, the empty and error forms [02 · P12].
- The tabs are E7's [patterns · E7]. The allowlist is E7's table form in a card frame, as B6 draws it. The approver rows are E7's "Who approves what" card turned into a form: E7 says those rows are "Set by your workspace admin", and this is where [board e7-approvals].
- Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`, `cards--daylight.png`, `e7-approvals--midnight.png`, `e7-approvals--daylight.png`.
- The settings menu is C1's `SettingsMenu` [C1 §4.4], used as drawn there.

## 3. Purpose, entry points and exits

Set what the email agent may do on its own, when it asks the sender, who approves each kind of item, and which senders and attachments pass the gate [INV · J10; 02 · N3].

| Part | What it governs | Source |
| --- | --- | --- |
| Agent level | Observe sorts and logs, and sends nothing; Advise sends routine internal replies on their own while the rest wait for the named approver; Act with approval (V1) opens tickets and sends external replies once approved | [PLAN · Autonomy, step by step; INV · F; 02 · P69] |
| Asking the sender | Below the floor, the agent asks the sender one clarifying question (M7) or hands the email to a person | [PLAN · Step by step 3; INV · M7] |
| Release rules | What each of the seven email types leads to; the daily reply's list and its reviewer-first switch | [02 · S4, N1, N2; 07 §10] |
| Approvers | Named people per item type; each gets M8 when an item waits | [02 · N3, P40; 07 §11 step 2] |
| Care agents who take complaints | New complaints go to them in turn; with nobody named, the draft goes straight to approval | [02 · P67] |
| Sender allowlist | The gate's first check; listed senders still need SPF, DKIM and DMARC; F7 adds to it | [PLAN · Step by step 2; ARCH · Email threats; 07b · 1] |
| Attachments | The type and size allowlist and the archive limits the gate applies | [ARCH · Email threats; 07 §12] |

- **Entry points.** The settings menu; F1's "Open email agent settings" [F1 §7]; F7's header link [F7 §7]; B5's side card [B5 §7]; J7's link to the allowlist in Connect data, which opens `?tab=senders` (B5 · Q4; **proposed**); the address typed.
- **Exits.** The settings menu; "Open the audit log" (J14) [INV · J10]; "Open quarantine" (F7) on the Senders tab; "Open recipient lists" (J11) beside the daily reply's list.

## 4. Layout

Inside C1: main at most 1180, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Widths are worked out from C1's rules; no measurement exists for an undesigned screen. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Email agent settings" first.

1. **Settings menu**: the `SettingsMenu` column (240, `basis-rail`) from 1024; below, the `disclosure` variant above the content column.
2. **Content column** (`grow min-w-0`), taking the rest of main with no narrower cap: 864 wide at 1440, 724 at 1280, 652 at 1024. A stack, gap 20 (`gap-page-region`), holding items 3 to 5.
3. **Page header**, plain, as E7, first in the content column: the title and a Mist line at the start; at the end a tertiary "Open the audit log" with `chevron-right`, shown with `audit.read`. The row is 50 high.
4. **Banner slot, tabs and panel**: the banner slot (view only, or the conflict banner); the Tabs (40 high, on a hairline); the panel, a stack of Cards, gap 16. Each Card pads 18 × 20 with gap 14 inside; its short controls sit in D1's summary grid (minimum 300, gap 16), so no Select stretches across the card [patterns · D1].
5. **Agent tab**, one form:
   - "Agent level": a fieldset of radio rows, each the level's word (500 14/20) over a Mist line.
   - "Asking the sender": one Select.
   - "Release rules": one RuleRow per email type, in F2's order, the rule in Mist at the end. Under "Scheduled KPI report": the Select "Approved internal list" with a tertiary small "Open recipient lists", and the Switch "Reviewer first" with its help line. Under "Analysis request": the Switch "Reviewer first". A compact info Banner at the foot while the saved level is Observe.
   - "Company domains" (**proposed**), after "Release rules": the domains as removable rows (a host name and a small `x` IconButton), or the empty line; under them the add row (Field "Domain", secondary "Add domain"). It is part of the form, so Save changes writes it.
   - The form's action row, under the last Card: primary "Save changes", tertiary "Discard changes", then the Mist `text-meta` line "Every change goes to the audit log."
6. **Approvers tab**, one form:
   - "Who approves what": one group per approval type: a head row (the type at 500, its default in Mist), then one row per named person (a Select and a small `x` IconButton), then a tertiary small "Add a person" (`plus`). Last, a read-only RuleRow for recipient list changes.
   - "Care agents who take complaints": the same rows, with "Add a care agent".
   - The action row, as above.
7. **Senders and attachments tab**:
   - "Sender allowlist", which writes each entry at once: the head (title and Mist line; tertiary small "Open quarantine" at the end); the add row (Address or domain, Note, secondary "Add sender"), wrapping; the table in a card frame (Sender, Note, Added by, Added, and the remove column), newest first; a footer row with "Show more senders" while another page exists.
   - "Attachments", a form: three rows, each the type and its extension in Mist at the start, the Switch and the Select at the end; under the zip row a Mist line with the archive limits; the action row.

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `SettingsMenu` (C1), `Tabs`, `Card`, `RuleRow`, `Field`, `Input`, `Select`, `Switch`, `Checkbox` in its radio form as the Inputs board draws it (a kit variant, as B2 uses it; no new value), `Table`, `Pill` (neutral `sm`), `Button` (primary, secondary, tertiary; small), `IconButton` (small), `Banner` (info compact, warning, critical), `ViewOnlyBanner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `ActionButton`, `Gate`, `SectionBoundary` [06 §6.4, §8, §14]. No new component.
- Icons, proposed and mapped at step 2.2 [05 §9]: `chevron-right`, `plus`, `x`.
- Code home, feature `email-agent` [06 §2.2]:
  - `components/`: `agent-settings-tabs.tsx`, `agent-level-card.tsx`, `confidence-card.tsx`, `release-rules-card.tsx`, `company-domains-card.tsx` (with `domain-item.tsx`, `domain-add-row.tsx`), `approvers-form.tsx`, `approver-group.tsx`, `complaint-assignees-card.tsx`, `sender-allowlist-card.tsx`, `add-sender-form.tsx`, `attachment-rules-card.tsx`, `settings-form-actions.tsx`.
  - `schemas/`: `agent-settings-schema.ts`, `approvers-schema.ts`, `sender-entry-schema.ts`, `file-rules-schema.ts`.
  - `services/`: `agent-settings-service.ts`, `approvers-service.ts`, `sender-allowlist-service.ts`, `file-rules-service.ts`, each with `.mock.ts` and `.http.ts`.
  - `store/`: one store per service in the workspace's registry [06 §6.3]. F7's "Add the sender" refreshes the allowlist store, which sits in the same feature (inferred).
  - `hooks/`, and `lib/agent-settings-query.ts` (nuqs, `tab`). Copy namespace `email-agent`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Agent level | enum `observe`, `advise`; `act_with_approval` (V1) | — | the checked radio | `GET /v1/workspaces/{ws}/agent-settings` → `autonomy` (**inferred**; `agent.setting.autonomy` [07b · 1]) | `features/email-agent/mocks/agent-settings.fixtures.ts` · `agentSettingsFixtures.northRegion` (advise); `.observe`; `.actWithApproval` (V1) |
| Confidence floor | integer, 50 to 95 in steps of 5 | % | "70%", tabular | → `confidence_floor_pct` (`agent.setting.confidence_floor` [07b · 1]); default 70 (approved, P79; F3's fixture already reads "Below 70%") | 70 |
| Release rules | seven `{ email_type, rule, reviewer_first, rule_label, editable }`; `rule` `send`, `approve`, `hand_over`, `quarantine` | — | RuleRows; a control only where `editable` holds | → `release_rules[]` [07b · agent.release_rule]; `rule_label`, display text from the API (**inferred**, as E7-Q2 (a)); `editable` (approved, P79) | KPI report and analysis request `send`, reviewer first off; complaint `approve`; alarm, change, management `hand_over`; unknown `quarantine`; `.reviewerFirst` |
| Approved internal list | `{ id, name }`; options `{ id, name }[]`, approved internal lists only | — | the Select | → `kpi_report_list`, `list_options[]` (**inferred**: the daily reply goes "to the approved internal list" [PLAN · What it handles] and no table says which; the API composes the options, so J10 imports nothing from J11's feature [P39]); the inside domains are `inside_domains[]`, lower-case host names, such as "operator.example" (batch 5.7) | "Optimisation team"; options "Optimisation team", "RAN optimisation", "Transport team" (J11's fixtures) |
| Company domains (**proposed**) | string[], lower-case host names, at most 20 | — | removable rows in the Agent tab's "Company domains" card; empty line when none | → `inside_domains[]`; written in the Agent tab's PATCH only when the list changed (batch 5.7, decision 2 (a); B166) | `["operator.example"]` in `agentSettingsFixtures.northRegion` |
| Settings version | integer | — | `If-Match` | → `ETag` [07b · agent.setting.version] | 7 |
| Approver groups | `{ subject_type, label, default_label, people[] { user_id, name }, editable }[]`, in the API's order | — | 4, item 5 | `GET /v1/workspaces/{ws}/approvers` (**inferred**; `workflow.approver_assignment` with `position` [07b · 1]) | `features/email-agent/mocks/approvers.fixtures.ts` · `approversFixtures.northRegion`: notes "Omer Farooq"; replies "Omer Farooq"; complaint replies "Ayesha Example"; reports "Muhammad Aziz"; list changes read only; `.nobodyNamed`; `.v1` |
| Care agents who take complaints | `{ user_id, name }[]`, in turn order | — | rows | the same → `complaint_assignees[]` (**inferred**, P67; where it is stored is J10-Q4) | the person of `meFixtures.careAgent`, and "Sam Example" (F8's other assignee) |
| Candidates | `{ user_id, name, role_label }[]` for one type | — | options "Omer Farooq · Reviewer"; names only, never an email [0009 · C5] | `GET …/approvers/candidates?subject_type=` (**inferred**: the API says who may decide [0009 · C13]); `complaint_assignee` lists care agents | `approversFixtures.candidates` |
| Approvers version | integer | — | `If-Match` | → `ETag` (**inferred**) | 3 |
| Allowlist | page of `{ id, pattern, kind, note, added_by { id, name }, added_at }`; `kind` `address` or `domain` | — | rows newest first, 50 a page | `GET /v1/workspaces/{ws}/sender-allowlist?limit=50&cursor=` (**inferred**; `intake.sender_allowlist` [07b · 1]); cursor paging [DID · Conventions] | `features/email-agent/mocks/sender-allowlist.fixtures.ts` · `senderAllowlistFixtures.northRegion` (below); `.long` (60, fixed seed [06 §7]); `.empty` |
| `pattern` | string, lowercase | — | as stored, in `bdi`; a domain adds the neutral Pill `sm` "Domain"; truncated with a tooltip [MP 7] | `data[].pattern` | below |
| `added_at` | RFC 3339, UTC | — | "2 Nov 2026"; the time in the tooltip and the accessible name | `data[].added_at` | below |
| Attachment rules | `{ media_type, label, extension, allowed, max_bytes }[]`; `archive_limits { max_depth, max_files, max_ratio }` | bytes; levels; files; times | "25 MB" (decimal MB); the limits line | `GET /v1/workspaces/{ws}/file-rules` (**inferred**; `intake.file_rule` [07b · 1]) | `features/email-agent/mocks/file-rules.fixtures.ts` · `fileRulesFixtures.defaults`: XLSX, CSV and ZIP allowed at 25 MB [PLAN · What it handles]; depth 2, 50 files, ratio 100 (approved, P79) |
| Rules version | integer | — | `If-Match` | → `ETag` (**inferred**; 07b gives `intake.file_rule` no version) | 2 |
| Session | zone, capabilities, flags | — | gates; the hint | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` (acts), `.twoWorkspaces` (Manager: view only), `.viewer`, `.careAgent` (A8), `.mvpRelease`, `.managerV1` |
| Error | `AppError`; `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden`, `.contentChanged` (412), and new `.senderAlreadyAllowed` (409), `.approverNotAllowed` (422) |

`senderAllowlistFixtures.northRegion`, all fake: "@example.com", note "CellScribe and company staff", added by "Ali Example" on 2 Nov 2026 · 10:15; "@operator.example", "The operator's teams", 2 Nov · 10:16, which covers F2's senders; "quality.desk@regulator.example", "Service quality desk", 9 Nov · 14:02. F7's held senders (`accounts@example.org`, `billing@unknown-sender.example`, `oss-scheduler@example.net`) are not on it, so the two pages agree [F7 §6; F2 §6].

**Field rules** (Zod; server `errors[]` land on the same fields; input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Approved internal list | required | "Choose the list the daily reply goes to" |
| A person row | a person chosen | "Choose a person, or remove this row" |
| | not twice in one group | "{name} is already named here." |
| | 422 from the API | "{name} can't approve this kind of item. Choose someone else." |
| Company domain (**proposed**) | trimmed and lower-cased on add; a plain host name such as operator.example | "Enter a domain such as operator.example" |
| | not twice | "This domain is already on the list" |
| | 20 at most | "You can add up to 20 domains" |
| | 422 on `/inside_domains/{i}` | "This domain was not accepted. Remove it or enter a different one." (under that row) |
| Address or domain | required | "Enter an address or a domain" |
| | an address, or `@` then a domain (**proposed**) | "Enter an address such as name@example.com, or a domain such as @example.com" |
| | 254 characters at most | "Use 254 characters or fewer" |
| | 409 from the API | "That sender is already on the allowlist." |
| Note | 120 characters at most (**proposed**) | "Use 120 characters or fewer" |

**6.1 Writes** (all **inferred**; one endpoint per owning module, J10-Q4)
- **Agent tab:** `PATCH …/agent-settings` with the changed fields only (`autonomy`, `confidence_floor_pct`, `kpi_report_list_id`, `inside_domains`, `release_rules[] { email_type, reviewer_first }`), `If-Match` and an `Idempotency-Key` made once per click [06 §6.4] → 200 with the new version. The API refuses three things with 422 on the field: a reviewer-first change on a rule `editable` does not allow (`/release_rules/{i}/reviewer_first`), `act_with_approval` with its flag off (`/autonomy`), and a list outside `list_options` (`/kpi_report_list_id`); a null `kpi_report_list_id` clears the choice (**proposed**, leftovers wave, 15 Dec 2026); a domain that is not a plain host name is refused as a schema error (`/inside_domains/{i}`). `inside_domains` is the whole list of the company's email domains, at most 20 (proposed), read and written with the Agent tab; an empty list makes every address outside (R26; batch 5.7, decision 2 (a)).
- **Approvers tab:** `PUT …/approvers` with `rows[] { subject_type, user_ids[] }` and `complaint_assignees[]`, in order, with `If-Match` and an `Idempotency-Key` → 200. A person whose role cannot decide the type answers 422 on `rows[i].user_ids[j]`.
- **Allowlist:** `POST …/sender-allowlist` with `{ pattern, note }` and an `Idempotency-Key` → 201 with the entry; 409 `/problems/sender-already-allowed`. `DELETE …/sender-allowlist/{entryId}` → 204. Undo posts the same pattern and note again.
- **Attachments:** `PUT …/file-rules` with `rules[] { media_type, allowed, max_bytes }`, `If-Match` and an `Idempotency-Key` → 200.
- Every write records an audit event with the actor, the setting and its old and new values [INV · J10; 07 §9].
- **Mocks** change the in-memory copy; F7's mock "Add the sender" adds to the same allowlist [06 §7].
- **Live updates:** 07 §8 names no settings event, so the stores refetch on `reset` and when the page regains focus (inferred, as F1's mailboxes); a change by someone else meanwhile is caught by `If-Match` (412).
- **Scenarios:** default; empty (an empty allowlist, nobody named); error (503); slow; no permission (403 gives A8). Partial and stale return the default.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch tab | A tab; arrow keys between tabs | Shows the panel; sets `?tab=`, replacing the history entry, as E7 | `agent_settings.read` | the unsaved-changes guard when the open form has changes [06 §10] | The panel shows | Its own error state |
| Choose a level, a floor, a list, a switch | The radio, the Select, the Switch | Changes the form only; nothing is sent until Save | `agent_settings.manage` | none | The control shows the choice; "Save changes" wakes | — |
| Save changes, Agent tab | Primary "Save changes" | 6.1 | `agent_settings.manage` | none | Toast "Email agent settings saved"; F1 and E7 show the new level on their next load | Section 8 |
| Add a person | Tertiary small "Add a person" or "Add a care agent" | Adds a row; focus moves to its Select | `approvers.manage` | none | The row shows | — |
| Remove a person | The row's `x` IconButton | Removes the row from the form | `approvers.manage` | none | Focus moves to "Add a person" of that group | — |
| Save changes, Approvers tab | Primary "Save changes" | 6.1 | `approvers.manage` | none | Toast "Approvers saved" | Section 8 |
| Discard changes | Tertiary "Discard changes" | Puts the form back to what is saved | as the form | none | The saved values show | — |
| Add sender | Secondary "Add sender", or Enter in its fields | 6.1; the entry joins the top of the table and the fields clear | `agent_settings.manage` | none | Toast "Sender added · {pattern}" | Section 8; input kept |
| Remove a sender | Tertiary small "Remove" on a row | 6.1; the row leaves; later mail from it is held | `agent_settings.manage` | none: the toast offers Undo, so nothing is lost | Toast "Sender removed · {pattern}" with "Undo"; focus moves to the next row's Remove, else the address field | Alert toast "Couldn't remove the sender. The request timed out." with "Retry" |
| Undo | "Undo" in the toast | Adds the entry again with its note | `agent_settings.manage` | none | Toast "Sender back on the allowlist · {pattern}" | Alert toast "Couldn't add the sender back." with "Retry" |
| Show more senders | Small tertiary in the table footer | The next 50 join the end | `agent_settings.read` | none | Focus stays; "{count} more senders loaded" is announced | An inline row: "Couldn't load more senders." with "Retry" |
| Save changes, Attachments | Primary "Save changes" | 6.1 | `agent_settings.manage` | none | Toast "Attachment rules saved" | Section 8 |
| Open quarantine | Tertiary small in the allowlist head | Opens F7 | `quarantine.read` | none | F7 opens | Hidden without it |
| Open recipient lists | Tertiary small beside the list | Opens J11 | `recipient_lists.read` | the guard | J11 opens | Hidden without it |
| Open the audit log | Tertiary in the header | Opens J14 | `audit.read` | the guard | J14 opens | Hidden without it |
| Retry | An error state's "Retry" | Loads that part again | as the part | none | The part fills | The error stays, with its reference |

- A busy Save shows its loading form, and the form is read-only until the answer, so one click sends one request [06 §8].
- Without the capability, each control stays visible and disabled, focusable, with the reason from `required_roles`, such as "Workspace admins change these settings" [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, Agent tab | the reads answer | Title "Email agent settings". Line "What the email agent may do on its own, and who approves the rest". Header link "Open the audit log". Tabs "Agent", "Approvers", "Senders and attachments". Card "Agent level", line "How far the email agent goes without a person": "Observe" · "It sorts and logs each email and sends no replies."; "Advise" · "Routine internal replies go out on their own; the rest wait for the named approver." (approved, P69); V1 "Act with approval" · "It opens tickets and sends external replies once the named approver agrees." [E7 §8]. Card "Asking the sender": Select "Ask when confidence is below", options "50%" to "95%", help "When CellScribe is less sure than this about what an email asks, it asks the sender one question, or hands the email to a person." Card "Release rules", line "What the email agent does with each kind of email". Card "Company domains" (**proposed**), line "Mail between addresses on these domains counts as inside the company. Everything else is outside."; each domain with a button "Remove {domain}"; Field "Domain", placeholder "For example, operator.example", button "Add domain"; with none, "No company domains yet. Until you add one, every address counts as outside." | default |
| Release rules | as Default | Rows (the rule words **proposed**, as F1's): "Scheduled KPI report" · "Replies on its own to the approved internal list", or with reviewer first "Waits for a reviewer, then replies to the approved internal list"; Select "Approved internal list", help "The daily reply goes to the sender and to this list." [PLAN · Step by step 8]; link "Open recipient lists"; Switch "Reviewer first", help "Hold the daily reply until a reviewer approves it. When off, it goes out on its own, with notes not yet approved marked 'pending review'." [02 · N1]; a second help line "When on, every report sent to a list also waits for a reviewer." (P123; ADR 0010 · O10-Q4). Turning the Switch off needs a fresh MFA check within 10 minutes. "Analysis request" · "Replies on its own to the internal sender", or "Waits for a reviewer, then replies to the internal sender"; Switch "Reviewer first", help "Hold each reply until a reviewer approves it." (approved, P79). "Customer complaint" · "Drafts a reply; a named approver decides". "Alarm or outage notice", "Change completed", "Management or regulator request" · "Hands it to a person". "Unknown" · "Holds it in quarantine; the workspace admin decides". Mist line "The other rules are fixed: complaints wait for their approver, and the rest go to a person." Action row "Save changes", "Discard changes", "Every change goes to the audit log." | default |
| Observe saved | the saved level is `observe` | Compact info Banner in "Release rules": "**Observe** is on, so nothing is sent. These rules apply at Advise." | `agentSettingsFixtures.observe` |
| Default, Approvers tab | `?tab=approvers` | Card "Who approves what", line "Each named person gets an email when an item waits for them." Groups and their defaults: "Notes on critical and major issues" · "With nobody named, reviewers and managers approve." [P3; P62]; "Replies held for review" · "With nobody named, reviewers and managers approve." [N1]; "Complaint replies" · "With nobody named, managers approve." [P40]; "Reports held for approval" · "With nobody named, reviewers and managers approve." [07b · 4]; V1 "External replies" and "Compliance packs" · "With nobody named, managers approve."; V1 "P1 tickets" and V2 "Change drafts" · "With nobody named, reviewers approve." Select placeholder "Choose a person"; option "Omer Farooq · Reviewer"; buttons "Add a person", "Remove {name}". RuleRow "Recipient list changes" · "Another workspace admin, never the one who proposed it" [INV · J11; P33]. Card "Care agents who take complaints", line "New complaints go to them in turn. With nobody named, each draft goes straight to the approver for complaint replies." (approved, P67); "Add a care agent" | default |
| Default, Senders tab | `?tab=senders` | Card "Sender allowlist", line "Mail from senders not on the list is held in quarantine. Senders on it must still pass SPF, DKIM and DMARC."; link "Open quarantine". Field "Address or domain", placeholder "For example, prs-scheduler@operator.example", help "A domain starts with @ and covers every address on it."; Field "Note", placeholder "Optional", help "Say who sends from it."; button "Add sender". Caption, for screen readers, "Senders on the allowlist"; headers "Sender", "Note", "Added by", "Added"; Pill "Domain"; "Remove"; footer "Show more senders". Card "Attachments", line "Attachments of other types, or over the size, are held in quarantine. Each one is scanned for viruses and opened without running macros." [PLAN · Step by step 2]; rows "Excel workbook" · ".xlsx", "CSV file" · ".csv", "Zip archive" · ".zip"; Switch "Allowed"; Select "Largest file", options "5 MB", "10 MB", "25 MB", "50 MB"; zip line "Archives may hold up to 50 files, nested 2 deep, and unpack to at most 100 times their size." | default |
| No type allowed | every Switch off in the form | Mist line under the rows: "With no type allowed, every email with an attachment is held." | — |
| Loading | first load of a panel | The header and tabs show at once. Each Card: its title, then 40-high blocks with 12-high labels in the controls' shape; the allowlist's five 48-high rows; `aria-busy="true"` on each Card | slow |
| Empty, allowlist | no entry | In the table frame, the Cards board's form [02 · P12]: "No senders yet" · "Add the address your OSS sends its reports from, or your company's domain. Until then, every email is held." · small secondary "Add a sender", which moves focus to the address field | `.empty`; empty |
| Empty, approvers | nobody named in a group | The group shows its default line and "Add a person" only | `approversFixtures.nobodyNamed` |
| Error | a read fails | In that part: ErrorState "Couldn't load the email agent settings", "Couldn't load the approvers", "Couldn't load the allowlist" or "Couldn't load the attachment rules" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry". The other parts keep working | error |
| Rate limited | 429 | On a read: as Error, with "Too many requests. Try again in {seconds} seconds."; on a write: an alert toast with the same line | `problemFixtures.rateLimited` |
| Validation | Zod, a 409 or a 422 | The messages of section 6 under their fields; focus moves to the first invalid field | `.senderAlreadyAllowed`, `.approverNotAllowed` |
| Saving | a write runs | The button keeps its label and shows its loading form; a status region says "Saving the changes" | slow |
| Error on save | 5xx or a time-out | Critical Banner above the action row: "Couldn't save the changes. Your input is kept. Try again." Time-out: "The request timed out. Try again; nothing will be saved twice." | error, then Save |
| Changed | 412 | Warning Banner at the top of the panel: "**These settings changed since you opened them.** Your changes are kept. Save again to replace them, or discard your changes to see the latest." | `problemFixtures.contentChanged` |
| Write refused | 403 on a write | Alert toast "You don't have access to change these settings."; `/v1/me` refreshes and the controls turn disabled | `problemFixtures.forbidden` on a write |
| View only | no `agent_settings.manage` or `approvers.manage` | `ViewOnlyBanner`: "**View only.** Ask your admin for a role that can change email agent settings." Controls disabled with their reason | `meFixtures.twoWorkspaces`, `.viewer` |
| No permission | no `agent_settings.read`, or 403 on the first read | A8 in place [06 §3.3] | no permission |
| Success | a write is done | The toasts of section 7 | default, then an action |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | J10 holds settings, not KPI figures or approvals; offline is the field app's [06 §9] | partial and stale behave as default |

## 9. Overlays and emails

- No overlay of its own. Nothing here is destructive: a removed sender can be added again, and the toast offers Undo, so O13 does not apply. Leaving or switching tab with changes raises the unsaved-changes guard, a form rule [06 §10]. The frame's O1 to O4, and O14 at the root; typed values are kept as a draft under P35.
- O4's help (proposed): "Set what the email agent does on its own, who approves the rest, and which senders and attachments get through. Every change goes to the audit log."
- **Emails.** J10 sends none itself. Its settings decide M6 (the release rules, and the daily reply's list), M7 (the floor), M8 (each named approver) and M9 (the allowlist and attachment rules hold an email) [INV · M6 to M9].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4: the menu first, with the content column beside it, 20 apart. At 1440 the content column is 864; at 1280, 724. The allowlist's four columns fit; the add row's fields sit side by side with the button |
| Laptop, 1024 to 1279 | Icon rail, padding 24 [02 · DS4]. The settings menu column stays at the start; the content column is 652 at 1024. The add row wraps the button under the fields |
| Tablet, 768 to 1023 | Menu sheet, padding 24. The settings menu becomes the full-width secondary Button "Email agent settings", first in the order, with the content column (header, then tabs) under it. The table scrolls sideways in its frame [05 §6.2]; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Bottom bar, padding 16. The tab list scrolls sideways and keeps the selected tab in view. Each control takes the full width under its label. Each allowlist row becomes a card: the sender (500, wraps anywhere), the note in Mist, "Added by {name} · {date}", then "Remove" at full width [board tables]. The action row's buttons stack at full width, the primary first |

Test widths 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise [C1] | Fade |
| Tabs, buttons | select, hover, press | Colour at `--dur-fast`; the underline moves at once | The same |
| Switch thumb | toggled | Slides at `--dur-fast` | At once |
| Rows added or removed | a person, a sender | Appear or leave at once; the rest close up without motion | The same |
| Busy button, toasts | a write | The icon spins; toasts slide in and out at `--dur-panel` | Still icon; fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

## 12. Accessibility

- `h1` "Email agent settings"; document title "Email agent settings · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"` here [C1 §12].
- Tabs (Radix): a `tablist` named "Email agent settings", arrow keys move and select, as E7's.
- Each Card is a `section` labelled by its `h2`. The level is a `radiogroup` named "Agent level", each radio described by its Mist line. Each Switch is `role="switch"` with `aria-checked`, named with its row, such as "Reviewer first for scheduled KPI reports".
- Approver groups are `fieldset`s with the type as `legend`; each Select is named "Approver {n} for {type}"; the remove button "Remove {name} from {type}". Visible labels come first in every name [WCAG 2.5.3].
- The allowlist table has its caption, `scope="col"` headers and a sticky header; a sender is React text in `bdi`; "Remove {pattern} from the allowlist" names each row's button; the times name the zone in their accessible name (P59).
- Errors: `aria-invalid` and `aria-describedby`; the first invalid field takes focus. Toasts `role="status"`, failures `role="alert"`; one polite status for "Saving the changes" and "{count} more senders loaded".
- Keyboard order: the settings menu, the header link, the tabs, the panel's controls in reading order, the action row. `--focus-ring` on every control; AA in both themes; Cards solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The Agent tab shows Observe and Advise, and Act with approval only with its flag on | "J10 shows the agent levels for the release" |
| 2 | Saving sends one `PATCH` with `If-Match` and one idempotency key, with the changed fields only | "J10 saves the agent settings with If-Match" |
| 3 | The floor offers 50% to 95% in steps of 5 and starts at 70% | "J10 offers the confidence floor" |
| 4 | Only rows with `editable` show a control; the KPI report row shows its list and its reviewer-first Switch, whose rule text changes when it is on | "J10 shows release rules and the reviewer-first switch" |
| 5 | Each approver group shows its default with nobody named; a person the API refuses shows the 422 line under that Select | Playwright: "J10 names approvers per item type" |
| 6 | Recipient list changes show as read only | "J10 shows list changes as another admin's" |
| 7 | Care agents can be added, removed and saved in order | "J10 names the care agents who take complaints" |
| 8 | Adding a sender writes at once, puts it first, and a duplicate shows the 409 line; removing shows Undo, and Undo adds it back | Playwright: "J10 adds and removes allowlist senders" |
| 9 | A sender added on F7 appears on the allowlist without a reload | "J10 shows a sender added from quarantine" |
| 10 | The attachment rows save their Switch and size; with none allowed, the warning line shows | "J10 saves the attachment rules" |
| 11 | 412 shows the changed banner and keeps the input; 5xx keeps the input and a retry reuses the key | "J10 keeps typed values after a failed save" |
| 12 | Switching tab or leaving with changes raises the guard | "J10 guards unsaved changes" |
| 13 | `?tab=` restores the tab on reload; an unknown value opens the Agent tab | "J10 keeps its tab in the URL" |
| 14 | Without the manage capabilities the view-only banner shows and every control is disabled with its reason; without `agent_settings.read`, A8 | "J10 shows view only and Access denied" |
| 15 | Loading, each part's error and the empty allowlist show their copy | "J10 shows its loading, error and empty states" |
| 16 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "J10 at the test widths" |
| 17 | No serious or critical axe violation in both themes, on each tab | Playwright: "J10 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**
- **J10-Q1 · P79:** the confidence floor starts at 70%, set from 50 to 95% in steps of 5; attachments up to 25 MB by default, 50 MB at most (P63); archives at most 50 files, 2 levels deep, 100 times their size, fixed by CellScribe and shown read only.
- **J10-Q2 · P79:** release rules only tighten: a reviewer-first switch on the KPI report and analysis request types, the other five fixed by S4 and N2. The API marks each row `editable`.

**Settled by ADR 0010 (20 Nov 2026):**
- **J10-Q3 · ADR 0010 (E7-Q3):** (a); a named approver group owned by `workflow`, managed in J10. The candidates list also offers groups.
- **J10-Q4 · ADR 0010:** (a); one endpoint per owner, each with its own version. The complaint rota lives in `workflow`; `intake.file_rule` gains a version.
- **J10-Q5 · ADR 0010:** (a); a pool. With nobody named, M8 goes to the fallback approvers.
- **P123 · ADR 0010 (O10-Q4):** J10's reviewer-first switch holds every report sent to a list; the agent's daily reply keeps S4.
- **Also · ADR 0010 (M6-Q8):** the inside-or-outside test is J10's domain list and fails to "outside"; the mailbox display name is at most 64 characters with no control characters, quotes, angle brackets or address-like text (M6-Q7); `intake.source` gains `mailbox_id` (J7-Q5).

**Open after ADR 0010:** **J10-Q4a** · which list the daily reply goes to, which `agent.release_rule` cannot hold; not answered.

**Settled in the group review (main thread, 20 Nov 2026):**
- The agent's budgets and link allowlist (`agent.setting`) are CellScribe's fixed values in the MVP; no control on J10 edits them.

**For a later step:**
- **J10-Q6 · Contract and route map** (step 2.5): the endpoints of 6.1; `?tab=` in 06b's J10 row, and J7's link to `?tab=senders`; `rule_label`, `default_label`, `role_label` and `editable`; the 409 type; the flag that shows Act with approval (`external_sends` is proposed: no flag names the level); `approvers.manage` in 06b's J10 row.
- **J10-Q7 · Step 2.2:** the icons `chevron-right`, `plus` and `x`.

**Built in batch 3.6** (27 Nov 2026): Built in `features/email-agent` (`agent-settings-*`, `sender-*`, `approvers*`). Removing a sender acts at once with Undo (no O13, §9). Turning reviewer first off answers the fresh two-step check. Sizes are decimal MB (P236).
