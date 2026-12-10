# J4 · Roles and permissions

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J4 · Roles and permissions [INV · J4] |
| Route | `/org/[organisationId]/roles`, route group `(app)`, inside the app frame (C1) in its organisation form: the last workspace's rail with Settings current, and the settings menu with "Roles and permissions" current (P53) [06b · J4; C1 §4.4, §4.5]. No query parameter |
| Release | MVP (no flag) [06b · J4]. Rows for V1 and V2 capabilities show only when the API lists them, which it does once their release is on [F4] |
| Label | confirmed [INV · J4; INV · Roles]. The read and the table's shape are **inferred**: no source names an endpoint for it [04 §4] |
| Can see it | Approved, P76 (b). Everyone in the organisation, read only: the table holds no workspace data. The capability for it is `roles.read`; 07b §4's `roles.read` row now follows P76 (J4-Q5) |
| Can act on it | View only. Roles and what they allow are fixed in the capability registry, in code [0007 · B9, B10; 07b §4]; people get their roles on I2 and J3. The web never compares roles and never works out a grant [0009 · C13; 06 §8] |

## 2. Reference

Not designed. Two models from "List and queue · E7 Approvals" [patterns · E7]:
- the role summary follows E7's side card, "Who approves what": a Card of RuleRows, the item at the start and the value at the end in Mist [05 §10.1 RuleRow; board e7-approvals];
- the permission table follows E7's table form, as B6 does [board e7-approvals--waiting-for-others].

Screenshots: `reference/screenshots/e7-approvals--midnight.png`, `e7-approvals--daylight.png`, `e7-approvals--midnight--waiting-for-others.png`, `e7-approvals--daylight--waiting-for-others.png`. The page header is plain [patterns · Page header]. The settings menu is C1's `SettingsMenu` (C1 §4.4), not redrawn here. Rows become cards on phones [board tables].

## 3. Purpose, entry points and exits

Show what each of the eight roles can and cannot do, from the API's own table, so an admin gives the right role and a person sees what a role allows [INV · J4].

- **The roles.** Eight roles and one machine identity [INV · Roles; 03 §7]: seven workspace roles in `core.membership` and organisation admin in `core.org_admin` [04 §5]. A person can hold a different role in each workspace [INV · Roles].
- **Where the table comes from.** The capability registry in `core.authz`, where each module declares its actions; the same strings `/v1/me` returns, published as an enum in the contract [07b §4; 0007 · F3, B10]. The API sends each role's name, its "can" and "cannot" lines, and one row per capability with each role's access, as display text in the request's locale, as `required_roles` is [0009 · C13]. The web shows it in the API's order.
- **Limits per item** show as the API words them: a field engineer and a care agent see only what is assigned to them; a workspace admin never approves their own recipient-list change; a care agent decides complaint replies only when named in J10 [07b §4; 02 · P33, P40].
- **What the fixture holds**: 07b §4 as amended in step 1C (section 6). ADR 0010 settled care agents' reads (E7-Q4): the API's table gives them `approvals.read` and `replies.read`, limited to their assigned complaints; only the fixture changes, never the page.
- **Entry points** (approved, P76 (b)). The settings menu's "Organisation" group, for everyone in the organisation; A8's link "See what each role can do" (the A8 spec now links to J4), so a person refused a page can see which role allows it; the address typed.
- **Exits.** The settings menu.

## 4. Layout

Inside C1. Main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the menu first, then a content column holding the header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Roles and permissions" first.

1. **Settings menu**: the `SettingsMenu` column (240, from 1024) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, `grow min-w-0`, a stack with gap 20; it takes the rest of main with no narrower cap: 864 wide at 1440 (as I1).
3. **Page header**, plain, first in the content column: the title and a Mist line; no action.
4. **Role summary**, a Card in E7's side-card form (padding 18 × 20, gap 10): the head (the title, then a 12/16 Mist line, gap 2); one RuleRow per role in the API's order: the role's name (500) at the start; at the end, in Mist, wrapping, two lines, "Can: {can}" and "Can't: {cannot}". A last RuleRow for integration keys when the API sends one (V1).
5. **Permission table**, in a card frame (`overflow-hidden`), a `VisuallyHidden` caption, a sticky header. The first column, "Permission", holds the label (500 14/20) and, when a role is limited, a Mist 13/20 line naming each limit ("Care agent: when named in Email agent settings"). Then one column per role, in the API's order, headers wrapping onto two lines, cells centred: allowed, a `check` icon and "Yes"; limited, a `circle-dot` icon and "Limited"; none, a `minus` icon in Mist with "Not allowed" for screen readers (icons proposed, mapped at step 2.2). Access is not a status, so cells use `text` and Mist, never the status colours [05 §3.3].
6. Rows come in groups, each opened by a full-width group row (the label at 500 12/16 Mist, `bg-table-head`), in the API's order: "Organisation" first, then the workspace groups.

## 5. Components

- Kit [components; 05 §10, §10.1]: `PageHeader`, `SettingsMenu` (C1), `Card`, `RuleRow` (P14), `Table`, `Tooltip`, `Skeleton`, `LoadingState`, `ErrorState`, `VisuallyHidden`, `ResourceView`, `Gate` [06 §6.4, §8]. No new component: the group row is a table row of the kit `Table` with one cell across the columns.
- Code home, feature `admin` [06 §2.2]: `components/roles-page.tsx`, `role-summary-card.tsx`, `permission-table.tsx`, `permission-group-rows.tsx`, `access-cell.tsx`; `services/roles-service.ts` (`.mock.ts`, `.http.ts`); `store/roles-store.ts` in the organisation layout's registry [06 §6.3]; `hooks/use-role-table.ts`. Copy namespace `admin` for the page's own words; every role and permission label is the API's.

## 6. Data

No times are shown, so no zone is named.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Roles | array `{ key, label, scope, can, cannot }`; `scope` `organisation` or `workspace` | — | the summary's RuleRows and the table's columns, in the order given; `key` keeps a column's cells in line and is never compared with anyone's role [0009 · C13] | `GET /v1/organisations/{organisationId}/roles` → `roles[]` (**inferred**; J4-Q2) | `features/admin/mocks/roles.fixtures.ts` · `rolesFixtures.mvp`: the eight roles with the inventory's lines, such as Manager, "Approve external replies and compliance packs; see everything in the workspace" and "Change data sources" [INV · Roles] |
| Groups | array `{ label, rows[] }` | — | the group rows | the same → `groups[]` (**inferred**) | "Organisation", "Data and loads", "Analysis and notes", "Approvals", "Reports and lists", "Email agent", "Administration" (proposed labels) |
| Row | `{ capability, label, cells[] }`; `cells` in the order of `roles[]`, each `{ access, limit_label }`; `access` `allowed`, `limited` or `none` | — | the label; one cell per role (section 4); each `limit_label` in the Mist line | the same → `groups[].rows[]` (**inferred**) | below |
| Integration keys | `{ label, can, cannot }` or null | — | the last RuleRow | the same → `integration_keys` (**inferred**, V1 with `integrations` [06b · Flags]) | null in `.mvp`; set in `.v1`: "Use only the scopes it was granted" · "Sign in to the interface" [INV · Roles] |
| Session | the organisation's capabilities | — | the guard | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdmin` (I1); `.twoWorkspaces` (Muhammad Aziz, no organisation capability: he opens the page, read only, under P76 (b)) |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `.timeout`, `.rateLimited`, `.forbidden` |

**What `rolesFixtures.mvp` holds.** Every MVP row of 07b §4, labelled from its "Allows" column, with "Readers" spelled out as Workspace admin, Manager, Reviewer, Engineer and Viewer [07b §4]. Among them, as amended in step 1C:
- "Give cause feedback" (`issues.label`): Engineer, Reviewer and Manager (P60).
- "Approve or reject a note" (`notes.approve`): Reviewer and Manager (P3).
- "Decide a complaint reply" (`approvals.decide.complaint_reply`): Reviewer and Manager allowed; Care agent limited, "when named in Email agent settings"; with nobody named, Managers decide, in the Mist line (P40).
- "Decide another admin's list change" (`approvals.decide.recipient_list_change`): Workspace admin limited, "never their own change" (P33).
- "See complaints" (`complaints.read`): the Readers; Care agent limited, "assigned only". "Reply to a complaint" (`complaints.reply`): Care agent.
- "See the approvals queue" (`approvals.read`) and "See sent replies" (`replies.read`): the Readers; Care agent limited, "assigned complaints only" (ADR 0010 · E7-Q4; the wording is the API's).
- The organisation rows (`organisations.manage`, `workspaces.read`, `workspaces.manage`, `users.manage`, `members.manage`, `roles.read`): Organisation admin only. On workspace rows the Organisation admin column is "none", with the Mist line "Organisation admins need a workspace role for this" (proposed copy).

`rolesFixtures.v1` adds the V1 rows of 07b §4 and the integration-key line; the mock drops a row whose release is off, as the API does [F4]. A unit test checks that every `capability` in the fixtures is in the generated enum [06 §15].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| View | Opening the page | Reads the table once per mount; it changes only with a release, so no event refreshes it | anyone in the organisation (P76 (b); J4-Q5) | none | The summary and the table show | The error state (section 8) |
| Retry | "Retry" in the error state | Reads the table again | as viewing | none | The page fills | The error stays, with its reference |

Nothing on the page writes. Giving someone a role is I2's; inviting with a role is J3's and O12's.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the read answers | Title "Roles and permissions". Line "What each role can do. CellScribe sets these; each person holds one role in each workspace." Summary title "The eight roles", its line "Set by CellScribe, the same in every workspace". RuleRows "{role}" · "Can: {can}" · "Can't: {cannot}", such as "Viewer" · "Can: Read everything in the workspace" · "Can't: Change anything" [INV · Roles]. Table caption "What each role can do". First header "Permission"; the role headers as the API names them. Cells "Yes", "Limited", and for screen readers "Not allowed" | default (`.mvp`) |
| V1 rows | a V1 release is on | The V1 rows join their groups, and the integration-key RuleRow shows: "Integration keys" · "Can: Use only the scopes it was granted" · "Can't: Sign in to the interface" [INV · Roles] | the toolbar's release V1 (`.v1`) |
| Loading | first load | The summary: its title, eight 38-high rows in skeleton; the table: its header row and ten 48-high rows; `aria-busy="true"` on both | slow |
| Error | the read fails | In the content column: critical icon, "Couldn't load the roles" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · "Retry". The settings menu keeps working | error |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| No permission | the person is not in the organisation, or 403 | Access denied (A8) in place, in its organisation form [A8 §8] | no permission |
| Not applicable | Empty, Partial data, Not enough data, Stale, Waiting for approval, Validation, Success, Offline | The registry is never empty, holds no figures, data age, approval or form, and the page writes nothing; offline is the field app's [06 §9] | empty, partial and stale behave as default |

## 9. Overlays and emails

- No overlay opens and no email is sent. The frame's O1 to O4, and O14 at the root [C1].
- O4's help (proposed): "CellScribe sets what each role can do. Give a person a role in each workspace from Workspace access, or when you invite them from Users."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with the content column beside it, 20 apart. At 1440 (864) the table fits its nine columns, role headers on two lines; at 1280 (724) it scrolls sideways in its frame, then focusable, `role="region"`, named "What each role can do" [05 §6.2] |
| Laptop, 1024 to 1279 | The icon rail, padding 24; the settings menu stays at the start; the table scrolls sideways in its frame. The summary's RuleRows wrap their end text |
| Tablet, 768 to 1023 | The menu sheet; the settings menu is the full-width Button "Roles and permissions", first in the order, with the content column under it [C1 §4.4]; the table scrolls in its frame; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Each RuleRow stacks the role's name over its two lines. The table becomes one card per permission, under its group's label [board tables]: the label (600), then "Yes: {roles}" and "Limited: {role}, {limit}" in Mist; "Not allowed" roles are left out of the card, which says so: "Others: not allowed" |

No pinned first column: a table with pinned columns is a proposed kit part waiting for V1 [02b §1].

## 11. Motion

- The page-change preset from the layout (fade, 8 px rise, `--dur-panel`); reduced motion, the fade alone [C1 §11].
- The settings disclosure opens with a height and fade change over `--dur-menu`; reduced motion, no movement. Skeletons pulse, still under reduced motion. Nothing else moves [05 §8].

## 12. Accessibility

- `main` holds an `h1` "Roles and permissions"; document title "Roles and permissions · CellScribe". The settings menu is `nav aria-label="Settings"` with `aria-current="page"`.
- The summary is a `section` named "The eight roles"; its rows are a description list, each role a term with its two lines as descriptions.
- The table: a caption; role headers `th scope="col"`; each permission label `th scope="row"`; each group a `tbody` whose first row is a `th scope="rowgroup"` spanning the columns. Icons are `aria-hidden`; each cell reads "Allowed", "Limited, when named in Email agent settings" or "Not allowed", so nothing rests on the icon or on colour [MP 6.11].
- While the table overflows, its frame is focusable and arrow keys scroll it. Keyboard order: the settings menu, then the table frame.
- No live region: the page does not change after it loads. `--focus-ring` on the frame; AA in both themes, Mist included; the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The summary shows the eight roles in the API's order, each with its "Can" and "Can't" lines | "J4 shows what each role can and cannot do" |
| 2 | The table shows every row the API sends, grouped, with one cell per role in the order of `roles[]` | "J4 renders the API's permission table" |
| 3 | The web holds no role list: a fixture with a renamed or a ninth role shows it unchanged, and no code compares role keys with the session | "J4 shows roles as the API names them" |
| 4 | `.mvp` shows `issues.label` for Engineer, Reviewer and Manager, and complaint replies limited for Care agent with its limit line | "J4 shows the step 1C grants from the fixture" |
| 5 | V1 rows and the integration-key line show only with a V1 release | "J4 shows V1 rows only when their release is on" |
| 6 | Each cell reads "Allowed", "Limited, {limit}" or "Not allowed" to a screen reader | "J4 names every access cell" |
| 7 | A person with no organisation capability (`meFixtures.twoWorkspaces`) opens the page read only; a person outside the organisation gets A8; loading, error and rate-limit states show their copy | "J4 shows its states" and Playwright "J4 opens for everyone in the organisation" |
| 8 | Every capability in the fixtures is in the generated enum | "J4 fixtures use only registry capabilities" |
| 9 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10; the table is permission cards at 390 | Playwright: "J4 at the test widths" |
| 10 | No serious or critical axe violation in both themes | Playwright: "J4 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J4-Q1 · P76:** everyone in the organisation may open J4, read only, since the table holds no workspace data. A8 links to it with "See what each role can do". 07b §4's `roles.read` row and the A8 spec now follow this.

**Settled by ADR 0010 (20 Nov 2026):**

- **J4-Q5 · ADR 0010 (J4 (b), J3-Q6):** an organisation-level "is in organisation" check through `core.shares_org_with`, which counts current members and organisation admins only; no new capability; the settings menu shows what the caller's capabilities allow.
- **J4-Q2 · ADR 0010:** the organisation's release tier decides the rows.
- **J4-Q3 · ADR 0010 (E7-Q4):** (a); care agents gain the reads (`approvals.read`, `replies.read`), limited to their assigned complaints by the module's query. Only `rolesFixtures` changes.

**For a later step:**

- **J4-Q4 · Contract** (step 2.5): the response shape, the group labels, and whether integration-key scopes (V1) list here or only on J15.

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`roles-*`). Every role may read this page (P240). The "Can" and "Can't" lines come from the inventory's role table.
