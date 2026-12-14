# O3 · Notifications

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O3 · Notifications [INV · O3] |
| Opened from | The top bar's bell, named "Notifications, {n} unread" or "Notifications", with the dot while anything is unread [C1 §9, §12]. On every page with the app frame |
| URL state | None [06b · O3]. Each item opens its own page; the footer opens J2 [J2 §3] |
| Release | MVP, no flag [INV · O3]. Approval items for V1 subjects follow their flags: external replies `external_sends`, compliance packs `compliance_packs`, P1 tickets `p1_tickets`; V2 change drafts `change_proposals` [E7 §1]. Service alerts have six kinds, four in the MVP (1C, emails, P112). V1 service alerts: licence expires (`plans_and_licence`) and a silent device (`field`) [INV · M10] |
| Label | confirmed [INV · O3: "approvals waiting, alerts, reports sent, finished analyses and emails held in quarantine; each opens its page"]. Hand-overs (approved, P70) and a broken audit chain (approved, P83) join them. Service alerts in the bell are approved (P96). The table `delivery.notification` and every endpoint are **inferred** [07b · 1; 04 §9.3]. The footer link to J2 is drawn [board navigation], which settles J2-Q6 |
| Can see it | Anyone with the frame. The API returns only the items meant for the person, in the current workspace [06b · O3; 07b · 1] |
| Can act on it | The person, on their own items: open, mark read, mark all read. No capability; each item's page checks its own [06 §8] |

## 2. Reference

Drawn on the Navigation board, open over the Approvals stage [board navigation]:
- A glass menu, 360 wide, `role="menu"` named "Notifications", under the bell at the end of the top bar.
- A head: "Notifications" in 600 at the start; the small tertiary "Mark all read" at the end.
- Four items, each a menu item of auto height, padding 10, aligned to the top: an 8 dot (6 down from the top, in the board's `--forest`) on unread items and an empty 8 space on read ones; a title, in 500 when unread and 400 when read; under it a Mist 12/16 line.
  - "A note waits for you" · "NR_0412_2 · 06:41" (unread)
  - "An email was held in quarantine" · "Sender not on the allowlist · 06:12" (unread)
  - "Daily report sent" · "Optimisation team · 07:00"
  - "Analysis finished" · "17 Nov · 31 issues · 06:38"
- A separator, then "Notification preferences" with the `sliders-horizontal` icon.

Files: `reference/extracted/boards/navigation.html`, the top bar and its menu; screenshots `reference/screenshots/navigation--midnight.png`, `navigation--daylight.png`. `--forest` is a board alias that product code does not use [05 §2.1]; its value is Emerald in both themes, which is `primary`, so the dot is `bg-primary` (inferred, no new value). The dot marks unread, not a status, and always carries a word for screen readers.

## 3. Purpose, entry points and exits

Tell the person what happened in this workspace that concerns them, and take them to it in one click [INV · O3]. The morning flow starts here: "a notification links to both" the worklist and the draft [DID · Morning triage], and a reviewer goes "Notification → Reports" [DID · Other flows].

- **Entry.** The bell [C1 §9].
- **Exits.** Each item's page (section 6.1): D4, F5, G2, J11, E6, F7, J21, E4, F3, J14; in V1 also G3, J19, J16; in V2 D14. "Notification preferences": J2. Closing returns to the page with focus on the bell.
- **What the bell holds.** Every notification is listed whatever the email preferences say; J2 changes email and chat only (J2-Q4, for the architect). Finished analyses show in the bell only, since no email carries them (approved, P77).

## 4. Layout

**Kind and size.** A glass `Menu`, `glass rounded-md p-menu-pad gap-menu-stack w-menu-wide` (360) [05 §10; 05b §7.4], below the bell, end-aligned, 4 from it (`sideOffset` from the token object's `spacing-1`, proposed). Portalled at `z-(--z-dialog)`; the glass top bar keeps its fill without its blur while it is open (approved, P56).

1. **Head.** `flex items-center justify-between`, padding 4 · 4 · 8 · 10 as drawn (`pt-1 pe-1 pb-2 ps-menu-item-pad`): "Notifications" in `text-card-heading`; the tertiary small `Button` "Mark all read", shown only while something is unread (inferred).
2. **List.** The items in the API's order: unread first, then newest first within each group, as the board orders them (inferred). Up to 20 at first (approved, P96). The list scrolls inside the space the viewport leaves (`max-h-(--radix-dropdown-menu-content-available-height)` on the panel, the list `overflow-y-auto`), while the head and the footer stay. No new height value.
3. **Item.** A link item: `h-auto items-start gap-menu-item-pad p-menu-item-pad rounded-sm`, highlight `bg-primary-soft`. At the start the 8 mark: unread `size-dot rounded-full bg-primary shrink-0 mt-unread-dot-nudge`, read the same box with no fill. Then a column: the title in `text-body`, `font-medium` when unread; the line in `text-meta text-text-muted`, tabular. The title wraps to two lines at most; the line truncates with a `Tooltip`.
4. **Show older.** When the API gives a cursor, the last list item "Show older notifications" (`h-menu-item px-menu-item-pad text-primary-text`) (approved, P96).
5. **Footer.** Separator (`h-hairline my-1 mx-menu-pad bg-glass-line`); the item "Notification preferences" with the leading `sliders-horizontal` icon in `text-text-muted` [board navigation].

`mt-unread-dot-nudge` is a 05b name for the board's 6 px under P7 (**proposed** name, no new value): it centres the 8 dot on the title's 20 line. The empty, error and loading forms sit where the list sits (section 8).

## 5. Components

- Kit [components; 05 §10]: `Menu` (label row, link items, separator), `Button` (tertiary small; secondary small for Retry), `Skeleton`, `Tooltip`, `Toast`, `VisuallyHidden`, `ResourceView` [06 §6.4]. The bell and its dot are C1's `IconButton`.
- No new component. The unread mark is the `size-dot` circle of `IconButton`'s dot in `primary` [05 §10].
- Icons, proposed for the step 2.2 mapping [05 §9]: `sliders-horizontal`, `circle-x` (the error state).
- Code home: feature `account` [06 §2.2]: `components/notifications-menu.tsx`, `notification-item.tsx`, `notification-list-states.tsx`; `services/notifications-service.ts` with `.mock.ts` and `.http.ts`; `store/notifications-store.ts`, created in the workspace's store registry and holding the list and C1's unread count, which C1 already reads [06 §6.3; C1 §6]; `hooks/use-notifications.ts`, `use-unread-count.ts`; `lib/notification-kinds.ts`, the kind to title and line map, presentation only (J2 already names this file for its rows) [J2 §5]. Copy namespace `account`.
- Under P39, the words F7 uses for a hold reason and F2 for an email type, which O3 also shows, move to the `common` namespace (inferred), since features never import each other.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Items | page of `Notification` | — | section 4, 20 a page | `GET /v1/workspaces/{ws}/notifications?limit=20&cursor=` (**inferred**: `delivery.notification` [07b · 1]; no source has the endpoint [04 §9.3]); cursor paging [DID · Conventions] | `features/account/mocks/notifications.fixtures.ts` · `notificationsFixtures.board` |
| `id`, `kind` | uuid; enum of 6.1 | — | the title (6.1) | each item (`kind` values follow J2's `event_kind` where they overlap [J2 §6]) | as 6.2 |
| `created_at` | RFC 3339, UTC | — | in the workspace zone, 24-hour: today "06:41"; yesterday "Yesterday · 18:05"; this year "16 Nov · 07:00"; else "16 Nov 2025 · 07:00" (approved, P96, as E1's times) | each item | as 6.2 |
| `read_at` | RFC 3339 or null | — | null: the dot, the 500 title and the hidden word "unread" | each item | as 6.2 |
| `params` | per kind (6.1) | — | the line's parts; figures tabular, with ICU plurals | each item (**inferred**; O3-Q4) | as 6.2 |
| `target` | `{ nav_id, params }` or null | — | the item's link, through `hrefFor`; null: the item is gone | each item (**inferred**, the shape of E7's `target` and B5's `steps[].target`) | as 6.2 |
| `subject_state` | `open`, `decided` or `gone` | — | "decided": " · Decided" ends the line; "gone": section 8 | each item (**inferred**; O3-Q4) | `.decided`, `.gone` |
| `next_cursor` | string or null | — | shows "Show older notifications" | the page [DID · Conventions] | `.long` |
| Unread count | integer | notifications | C1's dot and the bell's name | `GET /v1/workspaces/{ws}/notifications/unread-count` [C1 §6] | `notificationsFixtures.unreadCount` (2), `.unreadNone` (0), and `.unreadCountWorkspaceAdmin` (8, approved, P96) |
| Time zone | IANA name | — | named in the menu's description (section 12) | `/v1/me` → `workspaces[].time_zone` [06 §12] | `meFixtures.twoWorkspaces` ("Asia/Riyadh") |
| Live events | `{ type, resource_type, resource_id, version }` | — | not shown | `notification.created` (C1's, **inferred**) and `notification.read` (**inferred** here, so another tab's dots clear); `reset` [06 §6.5] | `lib/realtime/mocks/events.fixtures.ts` · `eventsFixtures.notificationCreated`, `.notificationRead` (proposed) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.unavailable` |

**6.1 Kinds.** Who receives each kind is the API's choice and O3-Q1's; the web shows what it returns [06b · O3].

| Kind | Title | Line | Opens | Goes to (O3-Q1, recommended) |
| --- | --- | --- | --- | --- |
| `approval_requested` | "A {type} waits for you", with E7's type words: note, reply, complaint reply, report, list change; V1 external reply, compliance pack, P1 ticket; V2 change draft ("An external reply waits for you") | "{label} · {time}", E7's `label` [E7 §6] | the item's page, as E7's Review and M8: D4, F5, G2, J11 `?change=`; V1 G3 `?pack=`, F3; V2 D14 [E7 §4.2; 06b · M8] | the person who must approve [INV · M8] |
| `alert` | "KPI alert · {group}" | "{KPI} below {limit} · {time}", or "above" | E6 of the latest run with `?group=` (06 Q16) [06b · M5] | everyone who may open E6 (`analyses.read`) |
| `report_sent` | "Daily report sent", "Weekly report sent", "Monthly report sent", "Report sent" (on demand) | "{list} · {time}" | G2 [G2 §3] | everyone who may open G2 (`reports.read`) |
| `analysis_finished` | "Analysis finished" | "{day} · {count, plural, =0 {no issues} one {# issue} other {# issues}} · {time}" | E6 [E6 §3] | everyone who may open E6 (`analyses.read`) |
| `quarantine_held` | "An email was held in quarantine" | "{reason} · {time}", F7's reason words ("Sender not on the allowlist") [F7 §8] | F7 with `?email=` [06b · F7] | everyone who may open F7 (`quarantine.read`) |
| `service_alert` (O3-Q2) | "The daily report is late"; "Data health is below your threshold"; "AI spend passed today's budget"; "A file couldn't be read" (`parse_failed`, 1C, emails, P112, N19); V1 "The licence expires", "A phone has been silent for 3 days" | late: "Usual time {time} · {time}"; health: "{day} · {score} of 100 · {time}"; spend: "{spent} of {budget} · {time}"; parse: "{file name} · {time}" (1C, emails) [J21 §8] | J21; E4 for low data health and for a parse failure; V1 J19, J16 [06b · M10] | workspace admins (`service_health.read`) [INV · M10]; the V1 kinds' wording and audience are settled with M10's spec and V1 planning |
| `reply_send_failed` (approved, P108) | "A reply couldn't be sent" | "{type} · tried 3 times · {time}", F2's type words | F3 [06b · F3] | the reviewer who approved the reply (1C, emails, P108; O3-Q10) |
| `report_not_built` (approved, P111) | "A report couldn't be built" | "{report title} · nothing was sent · {time}, {reason}" | G2 [G2 §8] | everyone who may open G2 (`reports.read`) |
| `hand_over` | "An email was handed to a person" | "{type} · {time}", F2's type words ("Alarm or outage notice") [F2 §6] | F3 (approved, P70) | workspace admins (P70) |
| `audit_chain_broken` | "The audit chain is broken" | "At event {seq} · {time}" | J14 (approved, P83) | workspace admins (P83) |
| `admin_assigned` (batch 5.8, decision 9) | "A new workspace admin" | "{person} made themselves admin of {workspace} · {time}", from `person_name` and `workspace_name`; in-app only: no email, and not in J2's rows, so it cannot be turned off | I2 of that workspace | the workspace's admins (I1-Q4) |

Line parts by kind (`params`, inferred): approvals `subject_type`, `label`; alert `group_name`, `kpi_name`, `direction`, `limit`, `unit`; report `report_kind`, `recipient_list_name`; analysis `day`, `issue_count`; held email `reason` (F7's codes); service alert `alert_kind` (six values, 1C, emails) with J21's `params`; hand-over `email_type`; failed reply `email_type`, `attempts`; report not built `report_title`, `reason` (1C, emails); chain `broken_at_seq`.

**6.2 Fixtures**, against `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) [D1 §6]:
- `.board`, the default for `meFixtures.twoWorkspaces` (Manager, North region): the board's four items exactly. Unread: the note on NR_0412_2, 06:41, from `approvalsFixtures.waitingForYou` (requested 06:40; the `notify` job writes the row after it [07 §7]), opening D4; the held "Account statement" from `billing@unknown-sender.example`, 06:12, from `quarantineFixtures.list` [F7 §6]. Read: "Daily KPI report · 17 Nov" sent 07:00 to the Optimisation team, `reportsFixtures.latestDaily` [G1 §6]; the run of 17 Nov, finished 06:38 with 31 issues, `runsFixtures.day17Nov` [E6 §6]. Its unread count is C1's 2.
- `.workspaceAdmin`, for `meFixtures.workspaceAdminOnly`: the three hand-overs of F2's fixed rows (08:15 `agentRunsFixtures.changeHandedOver`, 08:06 `.alarmHandedOver`, 07:05 `.regulatorDeskMvp`) [F3 §6]; one held email per row of `quarantineFixtures.list` (eight, 06:05 to 08:22); the alert "North cluster · PSCell change success below 70%" at 06:45, `alertRulesFixtures.northRegion` [J12 §8]; the report and the run of `.board`. Unread: those after 07:00, eight.
- `.serviceAlerts`: three items matching J21's `serviceHealthFixtures.reportLate`, `.healthLow` (17 Nov, 74 of 100) and `.overBudget` (USD 5.62 of USD 5.00) [J21 §8].
- `.chainBroken`: "At event 48,117 · Yesterday · 18:05", `auditChainFixtures.broken` [J14 §6].
- `.decided` (`.board` after the note's approval in E7's mock), `.gone` (the held email deleted in F7), `.allRead`, `.empty`, `.long` (45 on the fixed seed, three pages [06 §7]), `.readAllAccepted`.

Scenarios [06 §7]: default `.board`; empty `.empty`; error (503); slow; partial and stale behave as default; no permission does not apply (the list is the person's own).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open an item | Click, Enter or Space | Marks it read, `POST …/notifications/{id}/read` with an `Idempotency-Key` [06 §6.4]; closes the menu; a client navigation to `target` through `hrefFor` | the person's own; the page checks its view [06 §8] | the page's unsaved-changes guard when a form holds input [06 §10] | The page; the dot goes and the count falls | A failed mark does not stop the page; the item stays unread (inferred). A page the person can no longer open shows A8, a missing item its own "no longer exists" state |
| Mark all read | "Mark all read"; the menu stays open | `POST …/notifications/read-all` with `{ up_to }`, the newest `created_at` shown, so an item that arrives meanwhile stays unread (**inferred**) | own | none | The dots go, "Mark all read" hides, the bell drops its dot; C1's status says "No unread notifications" [C1 §12] | Alert toast "Couldn't mark your notifications as read. Try again." with "Retry"; the dots stay |
| Show older | "Show older notifications" | Loads the next 20 with the cursor; focus stays on the item | own | none | The rows join the end; a polite status "{count, plural, one {# older notification} other {# older notifications}} loaded" | In its place: "Couldn't load older notifications." with "Retry" |
| Open notification preferences | The footer item | Closes; opens J2 on the current workspace [J2 §6] | anyone signed in | the guard as above | J2 shows | — |
| Retry | The error state's "Retry" | Loads the first page again | own | none | The list | The error stays, with its reference |
| Close | Escape, a click outside, Tab, the bell again | Closes; focus returns to the bell | — | none | — | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | items load | Head "Notifications", "Mark all read". Items as 6.2 `.board`. Footer "Notification preferences" | default |
| All read | nothing unread | As Default without "Mark all read"; every item in its read form | `.allRead` |
| Loading | the first open in this frame | The head shows at once; three skeleton items: the 8 mark's space, a 12-high bar at 60 % and one at 40 %, 6 apart; `aria-busy="true"` on the list. Later opens show the stored list at once and refresh behind it [06 §6.4] | slow |
| Empty | no item | In the list, padded as an item: "No notifications" (`text-card-heading`) · "Approvals waiting for you, alerts, sent reports, finished analyses and held emails show here." (`text-secondary text-text-muted`). The footer stays | empty |
| No workspace | no membership [C1 §4.5] | "No notifications" · "Notifications belong to a workspace, and you're not in one yet." No request is made | `meFixtures.orgAdminNoMembership` |
| Error | the list fails | `circle-x` in `critical`, "Couldn't load notifications"; the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost."; "Reference {traceId}"; small secondary "Retry". The footer stays | error |
| Rate limited | 429 | As Error with "Too many requests. Try again in {seconds} seconds."; "Retry" waits [06 §6.2] | `problemFixtures.rateLimited` |
| New item | `notification.created` while open | The item joins in its place in the order without moving focus; nothing slides. C1's status announces the new unread count [C1 §12] | `eventsFixtures.notificationCreated` |
| Decided | an approval no longer waits | The line ends " · Decided", such as "NR_0412_2 · 06:41 · Decided"; the item still opens its page | `.decided` |
| Gone | `target` is null | The title as usual; the line "No longer available · {time}"; the item is `aria-disabled`, with the Tooltip "This item no longer exists" | `.gone` |
| Stale | live updates paused [C1 §8] | Opening O3 reloads the first page, keeping the old list on screen meanwhile; C1's pill speaks for the pause | `eventsFixtures.streamDropped` |
| Session ended | a 401 | A6 replaces the page [06 §5] | the toolbar's "End the session" |
| Not applicable | No permission, Partial data, Not enough data, Waiting for approval, Offline, Validation | The list is the person's own; items name approvals but hold none; there is no form | — |

## 9. Overlays and emails

- O3 opens no overlay. O14 can open over it from the root; the menu closes as the dialog takes focus (inferred).
- O3 sends no email. Its kinds parallel M4, M5, M8, M9 and M10, which J2 controls [J2 §3]; the bell lists them whatever J2 says. M10's six kinds are the report late, data health, AI spend, a file that couldn't be read, and in V1 the licence and a silent device (1C, emails). The failed-reply and report-not-built kinds have no email (1C, emails, P108, P111).

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 360 wide under the bell, end-aligned |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; items grow their hit area to 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The same menu under the bell, its width capped by the space the screen leaves (`max-w-(--radix-dropdown-menu-content-available-width)`, collision padding 16): about 358 at 390 (proposed; the boards draw a phone sheet for the switcher only) |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Menu | Open, close | Fade at `--dur-menu` | Instant |
| Items | Hover, highlight | Colour at `--dur-fast` | The same |
| Read state | Marked read | The dot and the weight change without motion | The same |
| New items, older items | Arrive | Appear in place, no slide | The same |
| Skeleton | Loading | The export's 1.6 s pulse | Still |
| Toast | A failed mark-all | Slides in at `--dur-panel` | Fade |

## 12. Accessibility

- **Trigger.** `aria-haspopup="menu"`, `aria-expanded`; its name carries the count [C1 §12].
- **Menu.** `role="menu"` named "Notifications" [board navigation], described by a hidden line "Times in Asia/Riyadh (UTC+03:00)" (proposed, P59's rule: the zone is named with no new visible text).
- **Items.** Each a `menuitem` link named "{title}, {line}", then ", unread" for an unread item (`VisuallyHidden`); the dot is `aria-hidden`. "Mark all read" and "Show older notifications" are `menuitem`s that keep the menu open; the footer item a `menuitem` link. A gone item is `aria-disabled` and keeps its place in the arrow order.
- **Keyboard.** Enter, Space or Down arrow opens [C1 §12]; focus goes to the first item, "Mark all read" when shown. Up and Down move in the visual order: Mark all read, the items, Show older, Notification preferences; Home and End jump. Escape closes and returns focus to the bell.
- **Live regions.** The unread count is announced by C1's one status region; O3 adds only the "older loaded" status. The failure toast is `role="alert"`; the error state is `role="alert"` when it appears after a retry.
- **Contrast and preferences.** AA in both themes; the unread mark is also a word and a weight, never colour alone. Solid under reduced transparency or solid surfaces. `focus-visible:focus-ring` on every item.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `.board`, O3 shows the board's four items, unread first, with their titles and lines, and the bell reads "Notifications, 2 unread" | "O3 lists the notifications unread first" |
| 2 | Each kind of 6.1 renders its title and line and opens its page through `hrefFor` | "O3 opens each kind's page" |
| 3 | Opening an item marks it read with one request, closes the menu and lowers the count | Playwright: "O3 marks an item read when it is opened" |
| 4 | "Mark all read" sends `up_to`, clears the dots, hides itself and keeps the menu open; a failure keeps the dots and shows the toast | "O3 marks everything read" |
| 5 | A `notification.created` event adds the item while O3 is open without moving focus, and the count is announced once | "O3 adds a live notification in place" |
| 6 | "Show older notifications" loads the next page with the cursor and announces it | "O3 loads older notifications" |
| 7 | Empty, no workspace, error, rate limited, loading, decided and gone show the copy of section 8 | "O3 shows each state" |
| 8 | Times read "06:41", "Yesterday · 18:05" and "16 Nov · 07:00" in the workspace zone, which the menu names for screen readers | "O3 formats times in the workspace zone" |
| 9 | "Notification preferences" opens J2 | Playwright: "O3 opens notification preferences" |
| 10 | Keyboard: the order of section 12; Escape returns focus to the bell | "O3 works from the keyboard" |
| 11 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; the list scrolls inside the menu, with the head and footer in place | Playwright: "O3 at the test widths" |
| 12 | No serious or critical axe violation in both themes, with unread, read, empty and error lists | Playwright: "O3 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O3-Q1 · P96:** approvals go to whoever must approve; alerts, sent reports, finished analyses and held emails to everyone who may open the item's page; admin-only kinds (service alerts, hand-overs, a broken chain) to workspace admins.
- **O3-Q2 · P96:** service alerts show in workspace admins' bell (P77).
- **O3-Q3 · P96:** 20 a page with "Show older notifications", unread first then newest, " · Decided" on an approval decided since, and "No longer available" for an item that is gone.

**Approved by the user on 20 Nov 2026 (02c §1):**

- **O3-Q10 · P108, P111:** O3 gains two kinds, "A reply couldn't be sent" (`reply_send_failed`, for the reviewer who approved the reply, opening F3) and "A report couldn't be built" (`report_not_built`, for everyone who may open G2), as in section 6.1. The kind names are confirmed with the contract (step 2.5).

**For the architect, at the start of Phase 2 (02b §5):**

- **O3-Q4 · The notification read.** `delivery.notification` holds a kind and a resource only [07b · 1], while each item shows names and figures. Recommendation: the read composes `params`, `target` and `subject_state` at read time through each owning module's read checks, so an item never shows text the person could not open; it joins E7's question on display text and structured facts [02b §1]. Also: which job writes the rows (delivery's `notify` [07 §7], for approvals, holds, hand-overs and the chain check), and whether J2's opt-out still writes them (J2-Q4).
**Settled by ADR 0010 (20 Nov 2026):**

- **O3-Q4 · ADR 0010:** accepted; the list is composed at read time; an item whose check now fails comes back as unavailable; page size 20.
- **O3-Q5 · ADR 0010:** accepted; a per-user channel carries `notification.created` and `notification.read`, with no content.
- **O3-Q6 · ADR 0010:** 30 days.

**Settled in the group review (main thread, 20 Nov 2026):**

- The unread dot uses `primary`, not the board's `--forest` alias. The Navigation board's notification times are sample text.

**For a later step:**

- **O3-Q7 · Contract (step 2.5):** the list, read, read-all and unread-count endpoints; the `kind` values aligned with J2's `event_kind`; the event names; the `params` per kind.
- **O3-Q8 · Shared words (P39):** F7's hold reasons and F2's email types move to the `common` namespace, so F2, F7 and O3 read one list; the main thread applies it to F2 and F7.
- **O3-Q9 · Tokens:** `--spacing-unread-dot-nudge` (6) joins 05b §7.4 under P7. Icons at step 2.2: `sliders-horizontal`.
