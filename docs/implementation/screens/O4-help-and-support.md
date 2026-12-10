# O4 · Help and support

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O4 · Help and support [INV · O4] |
| Opened from | The top bar's help button (`circle-help`), named "Help" [C1 §9, §12]. On every page with the app frame, in the same place on each, as WCAG 3.2.6 asks [DID · Accessibility] |
| URL state | None [06b · O4]. The content comes from the current page's navigation entry [06 §3.2] |
| Release | MVP, no flag [INV · O4]. Help texts of V1 and V2 pages ship with their pages' flags |
| Label | inferred [INV · O4: "help for the current page, how to reach support, a link to Service health (J21)"]. Help in one place on every page: confirmed [DID · Accessibility]. The help texts are in each page's spec (section 6.1; the six O4 adds are approved, P97). How to reach support is approved, P97 |
| Can see it | Anyone with the frame |
| Can act on it | Anyone. The link to J21 shows only with `service_health.read` (WA) [06b · O4; J21 §1] |

## 2. Reference

Not drawn. O4 follows the Navigation board's notifications menu: a glass panel 360 wide under its top-bar button, a head row in 600, a separator, then link items with a leading or trailing icon [board navigation]. The text styles are the Cards board's card line styles [board cards]. 05 §7 lists help among the glass menus [05 §7].

- Files: `reference/extracted/boards/navigation.html` (the notifications menu), `cards.html`. Screenshots: `reference/screenshots/navigation--midnight.png`, `navigation--daylight.png`, `cards--midnight.png`, `cards--daylight.png`.
- O4 is a `Popover`, not a menu: it holds prose, and a menu may hold only items (inferred). It keeps the menu's look.

## 3. Purpose, entry points and exits

Explain the page the person is on in two or three sentences, and tell them how to get help beyond it [INV · O4].

- **Entry.** The help button [C1 §9].
- **Exits.** J21, for those who may open it [J21 §3]; the support contact and the service status page, outside CellScribe (approved, P97); closing, back to the page with focus on the help button.

## 4. Layout

**Kind and size.** A non-modal `Popover` in the Menu's look: `glass rounded-md p-menu-pad gap-menu-stack w-menu-wide` (360, the existing token; proposed for a text panel) [05 §10]. Below the help button, end-aligned, 4 from it (`sideOffset` from the token object's `spacing-1`, proposed). Portalled at `z-(--z-dialog)`; the glass top bar keeps its fill without its blur while it is open (approved, P56).

1. **Head.** As O3's head (`pt-1 pe-1 pb-2 ps-menu-item-pad`): the `h2` "Help" in `text-card-heading`.
2. **This page**, a block (`px-menu-item-pad pb-2 gap-stack-text`): the page's title in `text-body font-medium`, the navigation entry's `title`; under it the help text in `text-secondary text-text-muted`. Left out when the entry has no `help`, and on A8 and A9, which have no entry [06 §3.3].
3. Separator (`h-hairline my-1 mx-menu-pad bg-glass-line`).
4. **Support.** The menu label "Support" (`pt-2 px-menu-item-pad pb-1 text-label text-text-muted`); one line in `text-secondary` (`px-menu-item-pad pb-1`); then link items in the menu item form (`h-menu-item gap-menu-item-pad px-menu-item-pad rounded-sm text-body`, hover `bg-primary-soft`):
   - "Service health and support", trailing `chevron-right`, with `service_health.read`;
   - "Contact support", trailing `external-link`, when the deployment sets a contact (approved, P97);
   - "Service status", trailing `external-link`, when the deployment sets `statusUrl` [A1 §6].

The help text wraps; the panel grows with it and scrolls within the space the viewport leaves (`max-h-(--radix-popover-content-available-height)`). No new height value.

## 5. Components

- Kit [components; 05 §10]: `Popover`, the Menu's label, item and separator looks, `Link`, `Tooltip`, `VisuallyHidden`. No new component.
- Icons, proposed for the step 2.2 mapping [05 §9]: `chevron-right`, `external-link`; the trigger's `circle-help` is C1's.
- Code home: a kit composition [06 §2.2]: `components/overlays/help-popover.tsx` and `help-support-links.tsx`, driven by `config/navigation.ts` (the entry's `title` and `help`), `lib/navigation` (the entry of the current path), and `lib/session` (`useCan`, and the public deployment settings A1 reads). No store or service of its own. The help texts live in the `shell` namespace, keyed by navigation ID, so the composition reads one namespace (proposed) [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Page entry | `NavEntry` | — | `title` and `help` (06 §3.2's `help?: MessageKey`) | `config/navigation.ts`, matched to the path by `lib/navigation` | none: configuration |
| Help text | message | — | 6.1 | `messages/en/shell` | none: copy |
| May open J21 | boolean | — | shows the J21 item | `useCan("service_health.read")` on the current workspace; on organisation and account pages the last workspace's [C1 §4.5] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` (yes), `.twoWorkspaces` (no) |
| Support contact | URL, `https:` or `mailto:`, or null | — | "Contact support"; hidden when null | public deployment settings, beside A1's `statusUrl` and `privacyUrl` (06 Q24); the field `supportUrl` is approved (P97) | `lib/session/mocks/public-settings.fixtures.ts` · `publicSettingsMvp` gains `supportUrl` `mailto:support@cellscribe.example` (approved, P97); `publicSettingsNoSupport` (approved, P97) |
| Status page | URL or null | — | "Service status"; hidden when null [A1 §13] | the same, `statusUrl` | `publicSettingsMvp` |
| Membership | boolean | — | picks the support line | `/v1/me` → `workspaces[]` | `meFixtures.orgAdminNoMembership` |

O4 reads no workspace data and shows no time, so no zone is named. It fetches nothing.

**6.1 Help for each page.** Every text below is the one its page's spec proposes in its section 9. The specs of E2, E3, E4, E5, J1 and J2 propose none; this spec proposes theirs (marked *O4*; approved, P97). A8, A9 and the pages outside the frame (A1 to A7, B1 to B4, the field app) have none.

| Page | Help text | Release |
| --- | --- | --- |
| B5 Setup checklist | "Each step opens the page where you do it. Finish the required steps to complete setup; the optional ones can wait." | MVP |
| B6 Invite your team | "Invitations go out by email. Each person joins with the role you give them; you can resend from Users." | MVP |
| B7 Setup complete | "This page shows what now runs in the workspace. Times are in the workspace time zone." | MVP |
| D1 Home | "Home shows today's load, the latest report, what waits for you and the top issues. Each card opens its own page." | MVP |
| D2 Worklist | "The worklist ranks the day's issues by the users or attempts affected. Keys: j and k move, o opens, Space selects." | V1 |
| D3 Episode | "An episode is one network-wide drop: the cells and KPIs it touched, when, and the cause they likely share." | V1 |
| D4 Issue analysis | "One issue on one cell for one day: the KPI against its normal, how serious it is, the likely causes and their evidence, and the note. Every figure in the note opens the rows it came from." | MVP |
| D5 Cell page | "Each tab shows one side of this cell. KPIs are drawn against the cell's own normal, learned from its recent days." | V1 |
| D6 Network health | "The heatmap shows how far groups and cells fell below their own normal each day. The map colours each sector by its worst issue on the latest day." | V1 |
| D7 Fault signatures | "A fault signature reads several KPIs together. When all its conditions are met on a cell, CellScribe names that cause." | MVP |
| D8 Capacity forecast | "Each cell's trend is projected forward to the week it reaches its limit. The risk for the next hour needs hourly data." | V1 |
| D9 Changes | "Register a change here, or send the change email to the workspace mailbox. CellScribe compares the same hours before and after the change, then gives one verdict." | V1 |
| D10 Change verification | "CellScribe compares the same hours before and after the change, for each KPI and cell. Accept the verdict when it is right; run it again after late files or new field results." | V1 |
| D11 Ask CellScribe | "Ask in plain words. CellScribe looks up the data with its tools, writes the answer from the facts it found and checks every number. Answers are not saved." | V1 |
| D12 Knowledge base | "CellScribe searches these documents when it writes a note, and cites the ones it used." | V1 |
| D13 Energy-saving advisor | "The advisor looks for hours when a cell has little traffic. Sending a candidate for approval drafts a change for a reviewer. Nothing is changed on the network." | V2 |
| D14 Change proposal | "A drafted change and the steps to undo it. Approving records the decision only. CellScribe does not change the network." | V2 |
| E1 Analyses | "Each row is one analysis run. Open a run to see its steps or its results." | MVP |
| E2 Start analysis | *O4:* "Choose the day, the cells and the KPIs, then start the analysis. You can follow each step while it runs." | MVP |
| E3 Upload files | *O4:* "Add KPI files here, up to 10 at a time and 50 MB each. Each file is checked as it arrives, and you can keep working while it uploads." | MVP |
| E4 Data health check | *O4:* "Data health scores how complete a day's files are. This page names what is missing and which results it limits." | MVP |
| E5 Analysis progress | *O4:* "Each step of the analysis as it runs. You can leave this page; the run goes on, and a notification tells you when it finishes." | MVP |
| E6 Analysis results | "The results of one analysis: issues ranked by the users or attempts affected, the network-wide episodes, the notes waiting for review, and the report." | MVP |
| E7 Approvals | "Approve or reject what waits for you. Review opens the item, where you can edit it first. Nothing leaves CellScribe until the named person approves it." | MVP |
| F1 Email agent overview | "What the email agent did today. Each figure and each type opens the emails behind it." | MVP |
| F2 Emails | "Every email the workspace mailbox received, with its type and what happened to it. Open one to follow it from start to end." | MVP |
| F3 Email run | "One email from start to end: the gate checks, what CellScribe understood, the tools it ran, the reply and how it was released." | MVP |
| F4 Processing queue | "Each row is a job CellScribe is running or has queued. A job that fails three times stops here. Retry it once the cause is fixed." | MVP |
| F5 Reply review | "Review a reply before it leaves CellScribe: the email it answers, who receives it, the rule that holds it and the source of every figure." | MVP |
| F6 Sent replies | "Each row is a reply the email agent sent. Routine internal replies go out on their own; the others go out after approval. Export the list for your records." | MVP |
| F7 Quarantine | "Emails that fail a check before processing wait here. Nothing has run on them. A workspace admin can release one, add its sender to the allowlist, or delete it." | MVP |
| F8 Complaints | "Each complaint shows what CellScribe found for the cells serving the place, and a draft reply. Edit it if needed, then send it for approval. Customer names and numbers are masked." | MVP |
| G1 Reports | "Every report CellScribe built, with its period, groups, data-health score and state. Open one to see it as it was sent, or create one. Schedules live in Settings." | MVP |
| G2 Report preview | "The report as it was sent: one sheet per KPI, the episodes, the notes and data health, with the operator's name and logo. Download it as Excel, or export a PDF." | MVP |
| G3 Compliance packs | "A compliance pack lists the regulator's KPIs against their thresholds and the cells pulling each average down. Edit the cover note, then send the pack for approval. Nothing leaves CellScribe until a manager approves." | V1 |
| H1 Manager overview | "Manager overview shows workspace health, the top issues and what waits for your approval." | V1 |
| H2 Team workload | "Team workload shows who holds open issues and approvals, and how long they have waited." | V1 |
| H3 Operations | "Operations shows emails handled, replies sent on their own, reports delivered on time and the data-health trend for a period." | V1 |
| I1 Workspaces | "Each workspace holds one network's data, people and reports. Only members see a workspace's data. Add yourself as its admin to open it." | MVP |
| I2 Workspace access | "Each person holds one role in each workspace. Add someone already in your organisation here; invite someone new from Users." | MVP |
| J1 Profile | *O4:* "Your name, language, theme and password. Theme and solid surfaces apply at once and are kept in this browser." | MVP |
| J2 Notification preferences | *O4:* "Choose which emails reach you in each workspace. The bell always shows everything." | MVP |
| J3 Users | "Everyone in your organisation, with their workspaces and roles. Invite people, resend an invitation, or deactivate an account here. Roles in each workspace are changed in Workspace access." | MVP |
| J4 Roles and permissions | "CellScribe sets what each role can do. Give a person a role in each workspace from Workspace access, or when you invite them from Users." | MVP |
| J5 Single sign-on | "Single sign-on lets people use their company account. Test it before you save. A directory group gives its members the role you map." | V1 |
| J6 Workspace settings | "The workspace's name, operator, region and time zone, its data health limits, and each KPI's target and alarm level." | MVP |
| J7 Data sources | "Where the KPI files come from: the workspace mailbox and uploads, with the last file and the state of each. The site list is uploaded here too." | MVP |
| J8 File formats and mapping | "How the columns of each source's files map to CellScribe's KPIs, and how each KPI is worked out. Test a change on the last file before you save it." | MVP |
| J9 Sites and cells | "Sites and cells tell CellScribe where each cell is. Import a file, then correct a row that came in wrong." | V1 |
| J10 Email agent settings | "Set what the email agent does on its own, who approves the rest, and which senders and attachments get through. Every change goes to the audit log." | MVP |
| J11 Recipient lists | "Lists of who CellScribe sends reports, alerts and the daily reply to. Every change waits for another workspace admin." | MVP |
| J12 Schedules and alert rules | "Set when reports go out on their own and who gets them, and which group limits send an alert. Times follow the workspace time zone." | MVP |
| J13 Action library | "Each card is a likely cause, with the actions CellScribe suggests on notes for it. Your workspace admin adds and changes them with your senior engineer." | MVP |
| J14 Audit log | "Each row is one event on this workspace's chain. Open a row to see its versions, hashes and, for 90 days, the prompt and output. Workspace admins can check the chain." | MVP |
| J15 Integrations | "Connect the tools your team already uses. A key lets your own agent platform use CellScribe within the scopes you choose. A key is shown once." | V1 |
| J16 Devices | "Each field engineer enrols a phone with a one-time code. Revoke a phone that is lost or no longer used; its data is wiped." | V1 |
| J17 Deployment and model | "This page shows the version and model of your own CellScribe install." | V1 |
| J18 Plans and usage | "Your plan sets what CellScribe may use. Usage is counted every night." | V1 |
| J19 Licence | "The licence file sets how many cells and which features this install may use." | V1 |
| J20 Branding | "The operator's name and logo on reports. Changes apply to reports built from now on." | MVP |
| J21 Service health and support | "Check that mail, files and jobs are flowing, and what AI costs today. Grant support read-only access here when they need to look." | MVP |
| K13 Field visits | "Plan a visit and assign it to a field engineer. It reaches their phone at the next sync, and its sessions show here once they upload." | V1 |
| K14 Field session | "A field session is one recording run from a phone. The map shows where it measured, and the tables give every reading. For a change, the verdict joins these results with the KPIs before and after." | V1 |

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open service health | "Service health and support" | Closes; a client navigation to J21 [06b · J21] | `service_health.read` | the page's unsaved-changes guard when a form holds input [06 §10] | J21 shows | A8 when the capability is gone [06 §3.3] |
| Contact support | "Contact support" | Opens the contact in a new tab, or the mail app for `mailto:` (proposed: the page may hold unsaved input) | anyone | none | — | — |
| Open the status page | "Service status" | Opens `statusUrl` in a new tab (proposed, as above; A1 opens it in the same tab, before any work exists) | anyone | none | — | — |
| Close | Escape, a click outside, the help button again | Closes; focus returns to the help button | — | none | — | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | a page with help, without `service_health.read` | Head "Help". The page's title, such as "Approvals", and its text from 6.1. Label "Support". Line "Ask your workspace admin first. They can give CellScribe support read-only access for a limited time." Items "Contact support", "Service status" | E7 with `meFixtures.twoWorkspaces` |
| Workspace admin | with `service_health.read` | As Default, with the line "Give CellScribe support read-only access for a limited time, and check that mail, files and jobs are flowing." and the first item "Service health and support" | `meFixtures.workspaceAdminOnly` |
| No help for the page | A8, A9, or an entry without `help` | The page block and its separator are left out; "Support" comes first | A8 in the frame |
| No membership | an organisation admin on I1, I2 or an account page | The page block as its entry gives; the line "Support access is given in each workspace, from its Service health page." No J21 item | `meFixtures.orgAdminNoMembership` |
| No contact set | `supportUrl` is null | "Contact support" is hidden; with no `statusUrl` either, the Support block holds its line only | `publicSettingsNoSupport` |
| Not applicable | Loading, Error, Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation, Success | O4 reads configuration and the loaded session only, and holds no data, form or action that can fail in place | — |

## 9. Overlays and emails

- O4 opens no overlay and sends no email. O14 can open over it from the root; the popover closes as the dialog takes focus (inferred).
- J21 is where a workspace admin grants support access; no email tells a support person of a grant (approved, P85).

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | 360 wide under the help button, end-aligned |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; link items grow their hit area to 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The same popover under the help button, its width capped by the space the screen leaves (`max-w-(--radix-popover-content-available-width)`, collision padding 16) (proposed, as O2 and O3) |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42).

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Popover | Open, close | Fade at `--dur-menu` | Instant |
| Link items | Hover, focus | Colour at `--dur-fast` | The same |

## 12. Accessibility

- **Trigger.** `aria-haspopup="dialog"` and `aria-expanded`, named "Help"; Enter, Space or Down arrow opens it, as for the other top-bar buttons [C1 §9, §12].
- **Popover.** `role="dialog"`, not modal, named by its `h2` "Help". On open, focus moves to the `h2` (`tabindex="-1"`, no ring for this programmatic focus), so a screen reader reads the help from the top (proposed). Tab moves through the links; Tab past the last, or Escape, closes it and returns focus to the help button.
- **Structure.** The page block is a `section` named by the page title; "Support" is a `section` named by its label. The links are a `ul` of links, not menu items.
- **External links.** Each name ends with ", opens in a new tab" (`VisuallyHidden`); the icon is `aria-hidden`.
- **Consistent help.** The button keeps its place and name on every frame page at every width [DID · Accessibility; WCAG 3.2.6].
- **Contrast.** AA in both themes, including `text-text-muted` on glass at 5.2:1 [05 §7]. Solid under reduced transparency or solid surfaces. `focus-visible:focus-ring` on each link.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | On E7, O4 shows "Approvals" and E7's text from 6.1 | "O4 shows the help of the current page" |
| 2 | Every navigation entry of a page inside the frame has a `help` key, and each key has its text in `shell` | Config: "O4 has help for every page in the frame" |
| 3 | On A8 and A9, the page block is left out and Support comes first | "O4 shows support only where a page has no help" |
| 4 | "Service health and support" shows only with `service_health.read` and opens J21 | Playwright: "O4 links to service health for workspace admins" |
| 5 | "Contact support" and "Service status" show only when their URLs are set, open in a new tab, and say so in their names | "O4 shows the support links the deployment sets" |
| 6 | An organisation admin with no membership sees the no-membership line and no J21 item | "O4 shows support without a workspace" |
| 7 | On open, focus is on the heading; Tab reaches each link; Escape returns focus to the help button | "O4 works from the keyboard" |
| 8 | The help button is in the same place with the same name at 1920, 1440, 1280, 1024, 768 and 390 | Playwright: "O4 keeps help in the same place on every page" |
| 9 | No serious or critical axe violation in both themes, with and without the J21 item | Playwright: "O4 passes accessibility checks in both themes" |
| 10 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "O4 at the test widths" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O4-Q1 · P97:** a "Contact support" link from a `supportUrl` in the public deployment settings (CellScribe's own for SaaS, the customer's team for a self-hosted install), hidden when not set; outside links in O4 open in a new tab.
- **O4-Q2 · P97:** the six help texts 6.1 proposes for E2, E3, E4, E5, J1 and J2 (marked *O4*).

**For the architect, at the start of Phase 2 (02b §5):**

- None. The public deployment settings are 06 Q24's, for Phase 4.

**For a later step:**

- **O4-Q3 · Public settings (06 Q24):** the `supportUrl` field joins `statusUrl` and `privacyUrl`, with only `https:` and `mailto:` allowed, when the contract and the Keycloak theme work fix them.
- **O4-Q4 · Help in V1 and V2:** the texts of V1 and V2 pages are reviewed when those releases are planned, with their specs' other questions.
- **O4-Q5 · Icons (step 2.2):** `chevron-right`, `external-link`.
