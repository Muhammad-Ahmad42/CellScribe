# Decisions raised in step 1C, from the emails on

The companion to [02b](02b-decisions-step-1c.md), which is full. The IDs continue 02b's. Sources use the tags of 02.

## 1. Emails

The user approved all eight decisions below as recommended on 20 Nov 2026 ("Approve all"); P107 is deviation D7 in 02 §10. With them, step 1C is complete.

The ten emails M1 to M10 were written and reviewed on 20 Nov 2026 by three writers in parallel. They share one frame, now in [05c](05c-email-frame.md): the writers had each set out its details, and the review settled one form and moved its open points there, so each email's spec gives only its own content. M2 and M3 are sent by Keycloak [0009 · C15]; M6 and M7 go back in the sender's thread through the workspace's mailbox.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P106 | **The email frame (05c).**<br>· one light column at most 600 wide, a narrow form under 480 (two new values, `email-width` and `email-narrow`), the system font stack;<br>· the operator's mark on workspace emails and CellScribe's on account emails;<br>· one button with the link written under it; one "Times in {zone}" line;<br>· a footer with why, the workspace, where to change it, "Replies to this email aren't read." and "Sent by CellScribe";<br>· sent as "CellScribe" from the deployment's notifications address;<br>· the shared parts of 05c §5, among them `EmailNotice` (`warning`, `critical`), `EmailIssueList`, `DigestList` and `ReplyBlocks` | Approve; or emails that follow the reader's dark mode | Approve |
| P107 | **Account emails (M1 to M3):**<br>· M1 names the organisation as well as the workspace, so the person can tell the invitation is genuine;<br>· M2 and M3 name no workspace and carry no workspace ID, since Keycloak sends them for an account that may have several or none: a deviation from the inventory's "each email names its workspace";<br>· M3 keeps "CellScribe never asks for your password by email." | Accept all; or M1 with the workspace only | Accept all |
| P108 | **The agent's reply (M6):**<br>· one link chosen by email type: E6 for the daily reply (D2 in V1), F3 for an analysis request, F8 for a complaint reply, and none in an external reply; one message in a thread can't carry a link per recipient, and care agents can't open F3;<br>· the thread form of 05c §3: no header, button or colours, the draft's own sign-off and one CellScribe line;<br>· an inbound email marked as machine-sent (the OSS's daily file) gets its reply on the approved list only, never back to the sending address;<br>· an analysis reply carries one chart image made by code inside the message, with full alt text;<br>· a send that fails three times tells the reviewer through a new O3 kind | Accept all; or no chart in the MVP | Accept all |
| P109 | **The clarifying question (M7):**<br>· fixed words: no model text, no quote of the email, no confidence figure;<br>· asked only of people inside the company; outside and machine senders are handed to a person;<br>· with no answer in 24 hours, the email goes to a person, and the question names that time | Accept all, or another wait | Accept all |
| P110 | **The approval request (M8):**<br>· two or more items for one person within 5 minutes go as one digest that opens E7;<br>· reminders and expiry by type: notes, held replies and held reports remind after 2 hours and expire after 24; complaint replies remind after 4 hours, expire after 3 days and go back to the care agent; list changes remind after 24 hours and expire after 7 days;<br>· nothing is decided from the email; it opens the item's page | Accept all, or other times | Accept all |
| P111 | **Reports and KPI alerts (M4, M5):**<br>· an on-demand report sent to a list from O10 uses M4's template;<br>· when no report can be built at its time, nothing goes to the list, and G2 and O3 say why; no second email when a late file arrives;<br>· five top issues in the email, the rest in the report; attachments up to 10 MB, a link only above that;<br>· M5 goes once per crossing, and again only after the group comes back inside the limit; on a partial day it waits as the report does and says "partial" | Accept all, or change any | Accept all |
| P112 | **Service alerts (M10):**<br>· six kinds: the report late, data health below the threshold, AI spend over budget, a file that can't be parsed (N19), and from V1 a licence near expiry and a silent device;<br>· each sent once per occurrence (per source and day, per day, per failed load, per day, at 30, 7 and 1 days, once per silence), with no "cleared" email;<br>· a disconnected mailbox and long job waits stay on J21 and in the bell;<br>· the licence alert goes to the organisation's admins, with dates in UTC; a silent device to the workspace admins and its field engineer | Accept all; or a daily reminder while a condition holds | Accept all |
| P113 | **Quarantine notices (M9):**<br>· the email shows the reasons, the time, the attachment count and the sender's address as plain text, never its display name, subject, text or file names, which an attacker writes;<br>· the first hold goes at once, then at most one digest an hour of what is still held, ten rows at most | Accept both; or a digest every 30 minutes; or one a day | Accept both |

### For the architect, at the start of Phase 2

These join 02b's lists:
- **The frame (05c §7):** filling the templates; one message per address; the logo inside the message; recording every send in `delivery.outbound`; organisation-level sends.
- **Invitations (M1).** Where the raw token is made, since the API keeps only its hash and job payloads hold IDs only; an organisation-admin invitation, since `core.invitation` needs a workspace while the first admin has none; the inviter's name through a narrow definer function shared with A2.
- **Keycloak's emails (M2, M3)** with backlog B22: the theme generator, the "24 hours" and "60 minutes" wording, mail scanners that use up a single-use link, and earlier links after a resend.
- **Thread replies (M6, M7).** Threading headers and the hosted mailbox's domain; a display name on `intake.mailbox`; what marks an address as outside the company; a classifier's second type; how an answer's run takes the first email's fields, and the job that holds M7's deadline.
- **Approvals (M8).** Who receives it (a pool or a rotation, teams, care agents: J10-Q5, E7-Q3, E7-Q4); the digest and reminder jobs; one composed approval read shared with E7.
- **Alerts and reports (M4, M5, M10).** The crossing state behind M5's once-per-crossing; which run M5's link names; how a group's daily figure is computed; dedupe keys; what counts as a non-urgent AI job; the field engineer's link as an `https` app link, since mail clients strip custom schemes; which held reports wait and the partial wait (joins J12-Q4, O10-Q4).
- **Quarantine (M9).** The digest job with its dedupe key (joins O3-Q4); how a hold after sorting is marked (F7-Q5).

### Settled in the group review

**The frame:**
- The writers set out the frame three ways; 05c settles one form, as most of them had it: padding 24 and 16 under 480; one "Times in {zone} · UTC{offset}" line, with times as "18 Nov 2026 · 06:05"; "Or copy this link into your browser:"; the footer's "Workspace: {name}"; the plain-text part starting with the brand name; an empty alt on a logo whose name is printed beside it; `FactTable` as a data table with row headers.
- The frame's own questions moved from M1 and M4 to 05c §7, where the specs had pointed at each other.
- In the cleanup: an organisation's email shows "Organisation: {name}" and its dates with "Dates in UTC"; a plain-text part starts with the name the header shows; a thread reply's zone line sits before the signature, and its text starts with the reply itself.
- O3 gains two kinds that P108 and P111 need: "A reply couldn't be sent" for the reviewer, and "A report couldn't be built" (O3-Q10; approved with P108 and P111).

**Specs and fixtures:**
- M10 has six kinds, adding the parse failure that N19 and 06b's M10 row give it; O3 and J21 list it.
- A failed outbound send is not "Mailbox disconnected" (G1, G2): outbound mail goes through the sender interface [07 §12].
- J2's Quarantine row reads "When an email is held", since F7 also holds after sorting; J2 lists the email footers among its entry points.
- F3's daily reply names 2 network-wide episodes, as E6 and G2.
- F2's Riverside complaint arrives at 07:05, as F8.
- M7 writes times as the frame does.

**Plan:**
- 05c is new. 06b: the email rows' link rule names M1 to M3's exceptions, and M9's row gains the digest's link to F7's list. Backlog B30: the hand check in real mail clients.

### Found in the sources and the plan

- **Note number checks differ between two designed boards.** NR_0412_2's note shows "5 of 5" checks on E7's board and "4 of 4" on D4's; NR_0388_1's shows "4 of 5" on E7 and "3 of 4" on E6. Each screen matches its own board for the pixel match; the fixtures keep both as two versions of the note until batch 3.1, where backlog B3's corrected set can align them with the user's approval.
- **D1's and E6's boards rank the top issues differently.** M4 follows E6.
- **Every email names its workspace** [INV] cannot hold for M2 and M3 (P107).
- **The plan's chart and its "no images"** (P108).
- **Nothing records an email's delivery** but reports and agent runs (05c E-A4).
- **The Product plan names a Teams card for approvals**, with no screen or email; it waits for V1 (M8-Q7).

## 2. Step 1D

The user approved all seven decisions below as recommended on 20 Nov 2026 ("Approve all"). P114 stands at (b), since the image's rights are not yet confirmed: it stays a development placeholder, and G1 replaces it before release unless the user confirms them. P120's moved paths are deviation D8 in 02 §10. With them, Phase 1 is complete.

Step 1D (20 Nov 2026) wrote the media plan [09](09-media-plan.md), the build plan [10](10-build-plan.md) and [10b](10b-build-plan-backend-and-release.md), the test plan [11](11-test-plan.md) and the traceability matrix [12](12-traceability.md) with 12a to 12f. The matrix traces all 115 specs and 1,450 test titles to the sources: every spec traces to a requirement, and every inventory item has a spec.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P114 | **The export's background image (09 Q1).** It has no author or origin on record | (a) You confirm you own it, or made it with a tool whose terms allow commercial use.<br>(b) A development placeholder only, replaced before release.<br>(c) Replace it now with a graded stock photo (G1 to G3) | (a) if you can confirm it; otherwise (b), with G1 as the replacement |
| P115 | **Media slots (09 Q2 to Q6):**<br>· the slots MED-1 to MED-8, with MED-3 (video) optional and no error-page image, since A8 and A9 use an icon;<br>· motion, if wanted, from the rendered shader video (V4): no licence risk, the brand's greens, a loop by construction; else no video;<br>· the field splash: the mark on white, with a dark variant (P91);<br>· with video, a small "Pause background" button on the sign-in pages (WCAG 2.2.2) | Accept all; or a stock clip (V1); or defer MED-3 and MED-5 | Accept all |
| P116 | **The test environment (11 T2 to T4):**<br>· one pinned Playwright container for the reference set and every pixel diff, since two Playwright versions are on record (its image is pulled with your approval at 2.1);<br>· tests run on a production-mode mock build with the scenario toolbar, which 06 §13 now allows;<br>· a "mid-range laptop" profile: CPU slowed 2×, 10 Mbps, 40 ms, median of five loads | Accept all, or change any | Accept all |
| P117 | **Baselines, data and CI (11 T1, T5 to T8):**<br>· an undesigned screen's captures at 1440 and 390, in both themes, become its baseline once its batch is approved;<br>· the email hand check (B30) moves to batch 5.6, when a real sender exists;<br>· one fixture source in `packages/contracts/fixtures/`, shared with the seed;<br>· CI workflows written now and run locally at each batch exit until a remote exists (nothing is pushed);<br>· test tools outside ADR 0006 asked for at their batch | Accept all, or change any | Accept all |
| P118 | **AI and field testing (11 T9 to T11):**<br>· a synthetic golden set at 5.4, then pilot data labelled before the pilot, kept outside the repository, gated on both top-20 overlap and cause agreement;<br>· two physical test phones with different chipsets, plus emulators;<br>· the radio API trial as a short batch during Phase 5, as the Product plan runs it "alongside the MVP" | Accept all; or the trial at 7.6 | Accept all |
| P119 | **Captures of the designed screens (11 §1.4):** release V1 with `field` and `manager_pages` off, so the rail matches (C1-5); E7 with `change_proposals` on, so its V2 rows show (E7-Q6 (a)); the fixture clock held at 18 Nov 2026 08:40 (D1-Q5); the Demo data badge's box masked from the diff and the toolbar hidden (06 Q17) | Accept, or change any | Accept |
| P120 | **Gaps the matrix found (12):**<br>· O7's Chip `choice` form with `ChipChoiceGroup` joins the kit (it adds no token);<br>· the API paths that moved from the DID (organisation paths for usage, licence and memberships; `POST /v1/devices`) are recorded as one deviation row now;<br>· full data export arrives in V1, with self-hosted installs;<br>· the plain % rank stays out (N14) unless the pilot asks;<br>· both speed targets are tested: the Architecture's worklist in 2 s and interactions under 200 ms, and the 2.5 s page load | Accept all; or data export in V2 | Accept all |

### For the architect, at the start of Phase 2

These join the brief of 10 §2:
- **Unused source parts (12f).** Six source endpoints no spec uses (`POST /sources`, `POST /mailboxes`, `GET /cells/near`, `GET` and `POST /webhooks`, outbound webhook events) and three tables (`analysis.model_version`, `delivery.webhook`, `delivery.webhook_delivery`); two capabilities no spec names (`members.read`, `cells.locate`).
- **Missing tables (12 G8).** Test points, checklists, azimuth estimates and energy candidates.

### Settled in the review

- The media slots are MED-1 to MED-8, since M1 to M10 name the emails.
- The build plan previews the emails with React Email's own preview in 3.7, before Mailpit arrives at 4.1; the security tests run in each module's batch and in full at 6.3; the radio trial moves to Phase 5 if P118 is approved.
- 06 §13's toolbar gains a fixture-variant control and a clock control, so every state a spec reaches through its fixtures is reachable (inferred from the definition of done).
- O10 gives `reports.create` to EN, MG and WA (P103); G1's disabled reason takes the settled form; J16 names `POST /v1/devices`.
- The specs that lacked a breakpoint, phone-size or accessibility test, and the emails' narrow-form test, gained one (12 G15).

### Found in the sources and the plan

- **Specs still to write for V1** (backlog B31 to B34): global search (I7), the visit report, the field results on D5, and the weekly review of misrouted emails.
- **Not planned yet:** drive-test and crowdsourced data (V2) and 3GPP XML performance files (V1 intake).
- **Two speed targets** in the sources (P120).
- **The media sources' licence pages** were read on 20 Nov 2026; Mixkit's terms could not be read, so its clip is not usable until they are.

## 3. The Phase 2 consultation

The one architect consultation that opens Phase 2 ran on 20 Nov 2026 [10 §2]. Its 128 entries, covering 192 question IDs, and the architect's answers are in `reviews/phase-2-consultation/`; [ADR 0010](adr/0010-phase-2-architecture-decisions.md) records them as proposed, with 27 rules and the starting values. Eight answers need the user. The user approved ADR 0010 and P121 to P128 as recommended on 20 Nov 2026 ("Approve all"); P128 is deviation D9 in 02 §10.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P121 | **The session's longest life (O14-Q3).** P98 ends an idle session after 30 minutes; nothing bounds an active one | (a) 12 hours from sign-in, a working shift; then sign-in again, with A6's new reason "limit".<br>(b) Another limit | (a) |
| P122 | **"Not sure yet" in O8 (O8-Q4).** P101 offers it so nobody guesses | (a) Kept as its own value and left out of retraining; disagreement between people also leaves an item out.<br>(b) Counted as a rejection of the cause | (a) |
| P123 | **Which reports wait for a reviewer (O10-Q4).** No source says | (a) J10's reviewer-first switch holds every report sent to a list; the agent's daily reply keeps S4.<br>(b) Only reports to external lists wait (V1) | (a) |
| P124 | **The floor for audit retention (07 §17 item 3).** Workspaces may shorten retention; the chain must stay checkable | (a) 12 months at least; older rows leave only as an archived segment with an anchor.<br>(b) Another floor | (a) |
| P125 | **A member's opt-out of list emails (E-A2).** J2 lets a member turn off report emails | (a) The opt-out drops that member from a list's send, and J11 shows "opted out".<br>(b) Lists always send; J2 covers personal emails only | (a) |
| P126 | **A hard stop for AI spend (M10-Q6).** Over budget, report notes, bulk re-runs and summaries are held | (a) At 120 % of the budget, all AI calls stop until the next day or a raised budget; classification then waits.<br>(b) No hard stop | (a) |
| P127 | **Cell identities in the site upload (K4-Q3, V1).** K4 names cells from what the phone reads | (a) The site upload gains optional ECI or NCI, PCI and ARFCN columns, extending P27; samples keep raw identities.<br>(b) The phone shows raw identities only | (a), confirmed against a sample site export |
| P128 | **A status for planned changes (K7-Q3, V1).** A baseline is taken before a planned change, but the source's `done_at` is required | (a) `workflow.change` gains `planned_at` and `status` (planned, done, cancelled), with `done_at` set only when done: a deviation from the source's table design.<br>(b) Baselines only after a change is done | (a) |

### Also from the consultation

- **Checked by the main thread:** J1-Q1 against Keycloak 26.8.1 (the update-password action); J21-Q6's longest grant is P32; J8-Q7, since the source keeps counters when a file sends them; J20-Q5, where P84's formats and size stand against the memo.
- **Inputs to collect, not decisions:** the tile source's licence for offline map packs (FA-15), a sample site export (P127), the pilot radio team's view on test-point distances (K13-Q7), the first self-hosted pilot (K1-Q10), and the company's domain (P93).

## 4. Batch 2.1

The scaffold ([ADR 0011](adr/0011-batch-2-1-scaffold.md)) and its security review raised four points for the user. The versions were read from the npm registry on 20 Nov 2026; none is installed. The user approved batch 2.1 and P129 to P132 as recommended on 20 Nov 2026, with the after-edit hook's fix for ESLint crashes.

### For the user

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| P129 | **sharp and libvips.** `next` 16.4.6 brings `sharp` 0.35.5 as an optional dependency for image optimisation, and `sharp` brings `@img/sharp-libvips`, under LGPL-3.0 | (a) Keep it, linked as its own installed package; add libvips to backlog B12's list for the lawyer's review.<br>(b) Leave it out (`ignoredOptionalDependencies`); 05 §12's responsive images then need another image service | (a) |
| P130 | **The OIDC client of the web tier (ADR 0005, "chosen at step 2.1").** The web tier holds the session and its clocks (ADR 0010) | (a) `openid-client` 6.9.1: a certified relying-party library for the server, with PKCE; the web tier keeps its own session cookie and clocks.<br>(b) Auth.js (`next-auth`): its stable line is 4.24.15, and it brings its own session model, which overlaps ADR 0010's clocks | (a), installed when the web tier's session is wired to Keycloak (10b), with approval |
| P131 | **The sanitiser of `SafeEmailBody` (06 §16, "chosen at step 2.1").** It runs in the browser, after the API's own sanitising | (a) DOMPurify 3.4.18, with an allow-list that drops scripts, handlers, remote images and active links.<br>(b) `sanitize-html`, built for Node and larger in a browser bundle | (a), installed with F5 at batch 3.1, with approval |
| P132 | **Where `SafeEmailBody` lives.** F5 §5 puts it in the `email-agent` feature, with its sanitiser in that feature's `lib/`; but O6 shows it too, O6 lives in `components/overlays` (ADR 0010, rule 1), and the kit never imports a feature (06 §2.3, P39) | (a) The kit: `components/ui/safe-email-body.tsx`, with the sanitiser in `lib/email-html/`; F3, F5, F7, F8 and O6 import it from there, and F5 §5 is amended to match.<br>(b) Keep it in the feature, and O6 shows the body some other way, no longer exactly as M6 sends it | (a); the lint exception (06d L10) already names (a)'s path, and moving it is one line |

## 5. Batch 2.2

Raised at the start of batch 2.2 and approved by the user on 20 Nov 2026, as recommended ([ADR 0012](adr/0012-batch-2-2-tokens-and-themes.md)):

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P15 | **How the full font families arrive** | (a) The Fontsource variable packages from npm, pinned by the lockfile and served by next/font/local.<br>(b) The projects' release files, committed.<br>(c) next/font/google, fetched at every build | (a) |
| P133 | **Image placeholders.** next/image's blur placeholders are `data:` images, which `img-src 'self' blob:` blocks | (a) `img-src` gains `data:`, keeping master prompt 8.4's blur placeholders.<br>(b) No blur placeholders; each image sits on its token colour | (a) |
| P134 | **Style attributes rendered on the server** (2.1 review note N2): next/image, Motion's first frame and chart geometry | (a) `style-src-attr 'unsafe-inline'`, with style elements still needing the nonce.<br>(b) Attributes blocked; the ground as a CSS background, no server-rendered motion state, geometry set from client code | (a) |


### From the batch 2.2 reviews

Approved by the user on 21 Nov 2026, all as recommended (ADR 0012).

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P135 | **How the ground image is served.** next/image re-encodes the export's JPEG to AVIF or WebP at fixed widths, and the browser scales it, so every pixel of the ground and of the glass panels on it differs from the captures that 3.1 must match within 0.1 % (P13) | (a) Serve the original file (`unoptimized`) while it is the export's placeholder, so the diffs can match; the AVIF and WebP widths return with G1, its replacement (B36). Phones then download the 279 KB file.<br>(b) Keep the optimised widths and mask the ground in 11's diffs; the blurred panels still differ | (a) |
| P136 | **The ground stays put while the page scrolls.** The export's root background scrolls with a long page and is scaled to its height | (a) Fixed behind the content, as built; the one-viewport captures look the same.<br>(b) Scroll with the page, as the export does | (a) |
| P137 | **The after-edit hook's lint budget** (B42). With L16, ESLint takes about 4.2 s on one file, the hook allows 1.8 s, and a cut-off passes silently; the stop-gate still lints at the end of every turn | (a) Give the hook's lint step 8 s and report a cut-off as a visible note.<br>(b) Leave it; lint runs only at the stop-gate | (a) |

## 6. Batch 2.3

Raised by the kit, the gallery and their reviews ([ADR 0013](adr/0013-batch-2-3-kit-and-gallery.md)). The user approved batch 2.3, ADR 0013 and all six as recommended on 21 Nov 2026, and accepted the reference's 1 px quirks (the uncentred icons in its narrow buttons and its overflowing laptop rail) as differences the kit does not copy. P138, P139, P141 and P143 are applied at the start of batch 2.4 (backlog B51); P142 is built with E6.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P138 | **The export's light stage on the Midnight Glass board.** A Daylight stage inside the Midnight board inherits Midnight's pale text, 1.13:1 on white, in the reference capture itself. The gallery fixes it (the stage sets its own text colour), which puts Glass Midnight at 2.0 % against the capture | (a) Keep the fix, and record the capture's text there as a known fault of the reference, so Glass Midnight is judged without it.<br>(b) Match the reference, and exclude that stage from the contrast check | (a) |
| P139 | **The Critical pill on a selected Midnight table row** reaches 4.31:1, below 4.5:1: the soft critical fill is see-through, so the row's selection tint shows under it. The export draws the same | (a) A pill in a selected row keeps the panel colour under its soft tint (existing tokens; a small change from the capture, re-measured on Tables).<br>(b) A brighter critical text colour for Midnight (a new token value).<br>(c) Accept 4.31:1 as the export's | (a) |
| P140 | **Kit parts beyond 05's list,** needed by the boards: the Menu choice item (a theme choice inside a menu, as `menuitemradio` items) and the chart parts shared by Sparkline, TrendChart and Heatmap (`chart-geometry`, `chart-table`, `chart-legend`) | (a) Approve them as built (05 §10.1).<br>(b) Fold them into the parts that use them | (a) |
| P141 | **Values with no token** that the kit borrows or holds in code: menus, popovers, tooltips, toasts and the skip link share `--z-dialog`; the HealthRing's 72 box and 30 radius, the trend chart's 10 edge and the sparkline's 3 dot are constants in `data-viz`; LoadingState's 40 block borrows `h-control` | (a) Add them to `tokens.json` with these values (a z scale for overlay, toast and skip link; the chart sizes in the TypeScript object; a skeleton block height) at the start of 2.4.<br>(b) Keep them as they are | (a) |
| P142 | **The select-all checkbox's mixed state** (E6). P44 keeps native checkboxes and names Radix "only where a mixed state is needed" | (a) The native checkbox with its `indeterminate` property, which browsers expose as mixed and which keeps the same look.<br>(b) Radix Checkbox for that one box, as P44 foresaw | (a), built with E6 |
| P143 | **Status pills without an icon.** Rule 9 says a status is an icon and a word; the kit's Pill makes the icon optional, and the Glass board's status list draws status pills without icons, as the export does | (a) A status tone requires an icon by type; the Glass board's list gains them and moves further from its capture in both themes.<br>(b) The icon stays optional; the specs and the design review keep the rule | (a) |

## 7. Before batch 2.4

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P144 | **The order of batches 2.4 and 2.5.** 2.4's frame is done when C1's criteria pass, but its session, capabilities, counts and live events are 2.5's data layer, which the plan placed after it | (a) The data layer first: 2.5 now, with the frame's session and counts as its sample feature, then 2.4 on those stores; two reports.<br>(b) Merge them into one batch and one report.<br>(c) The frame first, fed from a fixture in the layout for a while; the data criteria move to 2.5 | (a), by the user on 21 Nov 2026 |

## 8. Batch 2.5

Raised by the data layer and its reviews ([ADR 0014](adr/0014-batch-2-5-data-layer.md)). The user approved batch 2.5, ADR 0014 and all five as recommended on 22 Nov 2026; P147, P148 and P149 were applied at once (the 300 KB gate in CI, `--z-demo-badge`, the global error line).

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P145 | **How the browser learns the session times** (06 Q7, O14-Q5) | (a) Expiry headers on the forwarder's answers, a status route that never renews, an active-mark route and a sign-out route; every state-changing call same origin with `X-CellScribe-Request: 1`.<br>(b) A status route polled each minute | (a) |
| P146 | **The burst window for live events** | (a) 250 ms.<br>(b) Another value | (a) |
| P147 | **The JavaScript budget.** The live home route loads 281 KB gzip; the framework, React, Motion, Axios and Zod alone pass 200 KB | (a) 300 KB gzip per route, every script on a first visit, checked in CI; revisit at batch 3.1.<br>(b) Keep 200 KB and cut what can wait.<br>(c) Count only scripts before the page is interactive, with Brotli | (a) |
| P148 | **The Demo data badge's layer** | (a) `--z-demo-badge` at 45.<br>(b) Keep `--z-skip` | (a) |
| P149 | **Copy no spec gives** for a part that fails and the global error page | (a) As in the 2.5 report, without "Nothing was lost" on the global error page.<br>(b) Other words | (a) |

## 9. Batch 2.4

Raised while the app frame was built ([ADR 0015](adr/0015-batch-2-4-app-frame.md)). The user approved batch 2.4, ADR 0015 and all five as recommended on 23 Nov 2026, and they were applied at once: F6's access row, states and AC11 (P150); `?person=` in K13, 06b and K13's navigation entry (P151); `--dur-fade` in the token source, the page change's CSS fallback, the reduced presets, 05 §8 and 05b (P152); More's current pill on the phone (P153); C1 §4.1's landing order (P154).

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P150 | **Whether a care agent may open F6.** 07b §4 gives `replies.read` to the readers and the care agent, the agent limited to the replies of their assigned complaints (ADR 0010; E7-Q4), and the mock grants follow it; F6's "Can see it" says a care agent gets A8 | (a) 07b stands: F6 opens for a care agent with only their complaints' replies, F6's row and its AC11 are corrected, and the Email agent still lands a care agent on F8 (F1, then F8, ADR 0015 §6).<br>(b) F6 stands: `replies.read` loses the care agent in 07b and the mock grants, and F5 reads a complaint reply through `approvals.decide.complaint_reply` | (a) |
| P151 | **K13's `?engineer=` parameter** (K13 spec, 06b). Rule L7's lint refuses any string that is exactly a role name (`apps/web/lint/syntax-bans.mjs`), so the query name `engineer` cannot appear in the navigation config, and K13's entry leaves the person filter out for now | (a) Rename it `?person=` (a user ID, as H2's `?person=`), in K13's spec and 06b.<br>(b) Keep `?engineer=` and lift L7 for the navigation config's query lists | (a) |
| P152 | **CSS fades under reduced motion.** 05 §8's presets keep the page change's, the dialogs' and the toasts' fade under reduced motion, but its token rule (proposed) sets `--dur-fast`, `--dur-menu` and `--dur-panel` to `0s` under the same query. Motion's presets take their times from the TypeScript object and still fade; the CSS fallback that plays the first page change before Motion loads takes `--dur-panel` and shows the page at once | (a) A token `--dur-fade` (200 ms, the panel's time) that the reduced-motion block leaves alone, for the CSS fades the table keeps; 05 §8 and 05b gain the row.<br>(b) Leave it: under reduced motion the first page change after a load appears without its fade; every later one fades | (a) |
| P153 | **What the phone's bottom bar marks when the current page lives in More** (Analyses, Email agent, Changes, Settings and the rest, below 768). C1 §11 marks the current item, and the bottom bar holds only Home, Approvals, Reports and More, so on those pages it marks nothing (design review 2.4) | (a) More takes the current pill whenever the current area is in the sheet, and the sheet marks that area with `aria-current`; More, a button, gains no `aria-current`.<br>(b) Leave the bar unmarked; the top bar's area label says where the person is | (a) |
| P154 | **Where Settings lands.** C1 §4.1 says Settings opens the first page allowed "in the order of 4.4" (workspace, organisation, account), and AC5 says a care agent's Settings opens J1. Since P76 opens J4 to everyone in the organisation, 4.4's order lands a care agent on J4 | (a) Land in the order workspace, account, organisation, as built (ADR 0015 §6, §20); the menu keeps 4.4's order; C1 §4.1's line is corrected to say so.<br>(b) Keep 4.4's order for landing; AC5 changes to J4 | (a) |

## 10. Batch 3.1

Raised while the six designed screens were built ([ADR 0016](adr/0016-batch-3-1-designed-screens.md)). The user approved batch 3.1, ADR 0016 and all of P156 to P170 as recommended on 24 Nov 2026 (P155, P158 and P159 were decided on 23 Nov). Applied at once: P163 (the reference, the fixtures, the contract and D1), P167 (D4) and P169 (the rule in CLAUDE.md, the master prompt, 05, 06 and 11). P156 and P157 come before batch 3.2; P161 and P162 come in it; P160, P164, P165, P166, P168 and P170 confirm what is built.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P155 | **One composed read or one read per card on D1 and E6.** ADR 0010 R3 gives a screen that shows several modules' data one composed read; the D1 and E6 specs and 06 §3.1, approved later, give each card its own read and store. The architect recommended per-card reads (consultation of 23 Nov 2026) | (a) Per-card reads, as the specs have them; R3 applies only where one part mixes modules (H1, J21, with H1-Q3); each read carries a server-set `checked_at`, the route does not await the reads together, and E6's run read alone gates the page; a composed read may come later behind the services if D1's load needs it (B60).<br>(b) One composed read per screen (`/home` and E6's results), with the other features' cards fed by props | (a), by the user on 23 Nov 2026 |
| P156 | **Wide screens (raised from the user's review of E7 on 23 Nov 2026).** Main is capped at 1180 and centred (C1; 05 layout; the export). At 1920 × 1080 that leaves 278 px empty on each side, and the top bar's workspace switcher (x 268) does not line up with the page title (x 518) | (a) Keep it as is.<br>(b) Line up only the top bar's inner row with main.<br>(c) A wide breakpoint from 1600: main grows to about 1520, the top bar's inner row lines up with main, list and table columns flex while side cards keep their width (368 on E7). Needs a token (such as `max-w-page-wide`), an amendment to C1 and 05, a "wide" row in each spec's §10, and 1920 among the test widths. The 1440 captures do not change | (c), after 3.1 and before 3.2 |
| P157 | **Motion on the background (raised from the same review).** The ground is the export's still image; the export has only `cs-pulse`, `cs-spin` and `sc-shine`, and 05 §8 says nothing loops except loaders and the sign-in ambient background | (a) Keep it still.<br>(b) A slow CSS-only pulse on the ground's node dots: an SVG overlay with the image's viewBox and a slice aspect ratio so the dots line up at any size; opacity and transform only; Midnight's image ground only; off under reduced motion and reduced transparency, paused in hidden tabs, still in captures; no JavaScript. Amends 05 §8 and the motion skill.<br>(c) A looping video behind the app: about 2.5 MB, against "never behind dense data", and it needs a licensed source | (b), with P156 |
| P158 | **How the Midnight ground is drawn.** ADR 0012 §7 draws it with next/image; 05 §7 and the export set it as a CSS background on the page root. Chrome resamples the two differently, so the ground differed from the references by one colour level and up to 2.4 % of D4's pixels under the strict rule (P13). A page-wide one-level tolerance was added while building and removed again, unapproved | (a) The ground is a CSS background with the same file, still fixed (P136), hidden in Daylight and on solid surfaces; preloaded; without the blur placeholder. Amends ADR 0012 §7.<br>(b) Keep next/image and accept one level across Midnight page bodies | (a), by the user on 23 Nov 2026 |
| P159 | **"Upload files" on D1 for the Manager.** The board draws it enabled, but `files.upload` is Workspace admin and Engineer only (07b), and the Screen Inventory says a Manager may not change data sources | (a) Correct the B3 reference: the button is drawn disabled, as the export draws a disabled button.<br>(b) Give the Manager `files.upload`, as P60 did for cause feedback | (a), by the user on 23 Nov 2026 |
| P160 | **One capture over 0.1 %:** F5's Midnight approved-and-sent is 0.109 %. The difference is one colour level in text edges over the fixed, separately composited ground layer (P136) | (a) Accept this one capture as a recorded exception.<br>(b) Draw the ground with `background-attachment: fixed` (repaints on every scroll under glass; unsupported on iOS).<br>(c) Let the ground scroll with the page on this screen (against P136) | (a) |
| P161 | **Contrast the reference draws below 4.5:1 for enabled text** (`reviews/3.1/contrast.md`): D1's "Open approvals" and the waiting times, D4's "Critical" header pill, E7's pressed chip, O7's placeholder; and, at widths the reference does not draw, E7's unselected tabs, D4's "Open cell page", E6's tinted label and the view-only rows | (a) Correct the drawn colours in the B3 references and the kit tokens so every enabled text passes AA; the pixel match then uses the corrected references, as P58 and P159 do.<br>(b) Keep the references and record each as an accepted deviation from rule 11 (WCAG 2.2 AA) | (a), in batch 3.2 with the kit change; measured with the pulse at its peak (P157, `reviews/3.1a/contrast.md`) |
| P162 | **The unsaved-changes guard (B57)** is due "with the first batch that adds a form", and D4's and F5's editors are the first | (a) Build it first in batch 3.2, in the frame, before more forms arrive.<br>(b) Build it now, before 3.1 closes | (a) |
| P163 | **D1's top issues.** D1 §9 AC9, §6 and the contract say rank order; the board draws ranks 1, 6, 5, 7, 8, and the fixtures reproduce it. AC9 is held by an expected-failure test | (a) Correct the reference to rank order (1, 5, 6, 7, 8) and let AC9 say one row per episode.<br>(b) Keep the drawn order and change AC9 to match | (a) |
| P164 | **The D4 cause "Reject" button** is withheld until O8 (batch 3.3) but still looks enabled, as the board draws it | (a) Keep it as drawn until O8 arrives, since O8 is the next batch but one.<br>(b) Draw it disabled in the reference | (a) |
| P165 | **An external reply's approval is held on a live data source until O6 exists** (backlog B62); mock builds send as drawn, so E7's and F5's captures match. `lib/external-sends` is one rule for the button, the handler and the store | (a) Keep it.<br>(b) Hold it in mock builds too, and change the two captures | (a) |
| P166 | **Contract changes made while the screens were built**, for confirmation: `ApprovalSubjectType` uses 07b's `recipient_list_change` and `ticket` (a breaking rename); `checked_at` on every card read; `withheld_actions` beside `allowed_actions`; unified field names (`matched`, `all`, run `state`, issue `id`, `decided_by` as a person, `files_loaded`); the source's run `kind`, with 07b's column renamed `scope`; the `day` field on a reply's partial mark; note 4,000 and reply 16,000 characters (inferred); audit event names (inferred); Network health reads with `cells.read` | (a) Confirm them all.<br>(b) Name the ones to change | (a) |
| P167 | **D4 AC8 asks for `If-Match` on an approval; 07 §11.4 and E7, F5 and O7 use the content hash in the body**, and the contract follows 07 | (a) Correct D4 §6 and AC8 to the content hash.<br>(b) Change the contract to If-Match everywhere | (a) |
| P168 | **Key KPIs and Network health live in `analyses`** until D6 (batch 3.8) exists, since no source owns them | (a) Keep them there and move them with D6.<br>(b) Add a `network` source now | (a) |
| P169 | **The JavaScript limit (P147), reviewed now as agreed.** Signed in with data: E6 354 KB, D1 346, D4 about 334, E7 about 313, F5 about 305; the frame alone is 287. Signed out every route passes 300 | (a) Keep 300 KB for pages without data, and give data pages 360 KB signed in, measured on the live API in Phase 4 (B63); drop nothing now.<br>(b) Keep 300 for all and move d3 (18.6 KB) and other parts behind interaction, which still leaves D1 above it.<br>(c) Raise the single limit | (a) |
| P170 | **Small items built without a source, for confirmation:** A1's submit is disabled until the page is hydrated and the visitor is not redirected when signed in; the disabled reasons' words ("Your role in {workspace} doesn't allow this."), the load and missing states' words, "Shorten the reply to 16,000 characters or fewer."; the outlined heatmap square for no data; O7's copy in a `reject` namespace; SourceLink in Inter on D4 and F5 where the export's CSS says JetBrains Mono; coarse-only spacing (chips 12, EvidenceRow 16, FigureSourceRow 24, 44 for compact rows holding a control, 8 of top room for tabs); F5's failed banner on a panel while the partial ones show the image | (a) Confirm them all.<br>(b) Name the ones to change | (a) |

## 11. Batch 3.1a

Raised while the frame's follow-ups were built ([ADR 0017](adr/0017-batch-3-1a-frame-follow-ups.md)). The user approved batch 3.1a, ADR 0017 and all five as recommended on 25 Nov 2026. P175 is applied at once (`scripts/checks/js-budget.mjs`, `data-routes.json`); P171 and P174 come in batch 3.2 with P161; P172 and P173 confirm what is built.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P171 | **Line length on wide screens.** P156 lets the main columns grow. On F5 at 1920 the email's and the reply's lines run to about 140 characters, where 1440 gives about 95. Tables, lists and charts use the room well; running text does not | (a) From 1600, running text (the email body, the draft reply and its editor, a note's text where it is in a main column) is at most as wide as at 1440, 680.<br>(b) Leave it | (a), in batch 3.2 |
| P172 | **The pulse's shape.** P157 says "a slow CSS-only pulse". A constant loop costs most of a core on a machine without a graphics card, since every changed frame blurs the glass panels again (ADR 0017 §5) | (a) As built: a wave of 3.2 s every 12 s, in steps of 200 ms, peaking at 17.5 % (a higher peak took text on the image below 4.5:1), inside the app frame only, since nothing on the sign-in page could stop it (WCAG 2.2.2).<br>(b) A constant, smoother loop, at that cost.<br>(c) No pulse | (a) |
| P173 | **Values of the wide layout no source gives:** the side columns' limits are their 1440 widths (383 on D1 and E6, 368 on E7, 396 on D4, 381 on F5), and Network health counts as one; a side card alone in its row still fills it; D4's chart is drawn at its frame's width, 196 high, from 1600, instead of scaled; E7's card actions share one width, 307, from 1600 | (a) Confirm them all.<br>(b) Name the ones to change | (a) |
| P174 | **Text drawn on the image can land on one of its dots**, apart from the pulse: A1's "Invitation only…" line lies on two dots at 1920 × 1080 (1.00:1 there, at rest), and D1's "Key KPIs" heading and D4's "Ask about this issue" pass over dots while the page scrolls. 05 §7 allows A1's footer on the ground; page headers are drawn there too | (a) With P161 in batch 3.2: give text on the ground its own protection, by the smallest change that keeps the captures (for example a soft night shadow behind the text, or a scrim on A1's footer wide enough for 1920).<br>(b) Accept it as drawn | (a) |
| P175 | **The signed-out script gate is nearly full.** `js-budget.mjs` holds every route to 300 KB; E6 is at 299.8 and D1 at 299.5, and the unsaved-changes guard (P162) adds to every framed page. P169 gives a page signed in with data 360 KB | (a) The gate takes P169's limits: 360 for the routes that show data, 300 for the others; the full measure stays in Phase 4 (B63).<br>(b) Keep 300 for all and cut before 3.2 adds anything | (a) |

## 12. Batch 3.2

Raised while sign-in and setup were built ([ADR 0018](adr/0018-batch-3-2-sign-in-and-setup.md)). The user answered P176 on 25 Nov 2026, before B6 was built, and approved batch 3.2, ADR 0018 and P177 to P188 as recommended on 26 Nov 2026. Applied at once: P177 (the references keep their ground layer, so P160's exception is no longer needed: F5's sent state is at 0.018 %) and P188 (the budget allows 305 KB for the signed-out sign-in pages, `scripts/checks/js-budget.mjs`). P187 is built. P181, P182, P184 and P185 come with the API (backlog B74, B75); the others confirm what is built.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P176 | **O12 Invite people was planned for 3.6, but B6 (3.2) opens it.** | (a) Build O12 in 3.2.<br>(b) Build B6 without it, its button held back until 3.6 | (a), **approved on 25 Nov 2026** |
| P177 | **The corrected references draw the Midnight ground in a layer of its own.** With P174's shadow behind the text on the ground, all 13 Midnight captures differ from references whose ground is painted on the page's root: by at most 10 of 255 levels, over 0.8 to 2.3 % of the pixels. It is how Chrome rounds a soft shadow on one layer or on two; nobody can see it. The app's ground is a fixed layer of its own (P136) | (a) The references' ground is a fixed layer too, as the app's: all 26 captures pass at 0.1 % (highest 0.067 %), and F5's sent state needs no exception any more (0.018 %, P160).<br>(b) Keep the references' ground on the root and record 13 exceptions.<br>(c) Take the shadow off, and accept text on the dots as drawn (P174's other option) | (a) |
| P178 | **The contrast values P161 and P174 left to this batch.** The tinted card on the image `rgba(5, 60, 44, 0.82)`, the pressed chip `rgba(14, 42, 32, 0.9)`, the placeholder `#B2C5BD`, D4's header pill on its solid ground, and five soft Night shadows (1, 2, 3, 6 and 10 px) behind text drawn on the image | (a) Confirm them.<br>(b) Name the ones to change | (a) |
| P179 | **The guard and the drafts, where the sources leave room.** The question's words ("Leave without saving?", "Sign out without saving?", "Switch workspace without saving?", "Stay"); a link's leave keeps the drafts, signing out and switching clear them and say so; the browser's Back button is not held, since the App Router cannot hold it, and the draft is there on return; if the question's code cannot load, the browser's own box asks; a draft lives 12 hours (the session's longest life) and a tab keeps 64 K characters of them, oldest dropped first (A6-2) | (a) Confirm.<br>(b) Name the ones to change | (a) |
| P180 | **What a draft holds on D4 and F5.** ADR 0009 · C14 says a draft holds only what the person typed, with no fetched data. A note or a reply is edited whole, so its first keystroke keeps all its text, fetched words with it (a reply can name a customer). B2, B3 and O12 keep changed fields only | (a) Accept it for D4's note and F5's reply: the text is the thing being written, it stays in the tab, is cleared on save, send, sign-out, switch and after 12 hours.<br>(b) Keep only the differences, and rebuild the text on return, which fails when the text changed meanwhile.<br>(c) No draft on F5 | (a) |
| P181 | **B3's mailbox address: typed (P47), or with ADR 0010's random part.** P47 lets the admin type the part before the @ and 409 says when it is taken; 07 §17 item 8 gives the hosted address a random part, so it cannot be guessed. The security review adds that the 409 tells any admin which addresses other customers use on the shared domain | (a) P47 as built: typed, unique on the domain, 409 when taken, with a limit of tries per person added to the contract (the number to be set with the API); unknown senders are already held by the allowlist.<br>(b) Typed plus a random part ("kpi-reports-7f3a"), no 409; the form shows the address after creation | (a): the address is the customer's to give out, and guessing one gets a mail quarantined, not read |
| P182 | **The first admin's invitation names no workspace** (none exists yet), and A2 has only the "Join {workspace}" form | (a) A2 gains one state, "Join {organisation}": title and line with the organisation, then the same form, landing on B1; the invitation's `workspace` is null.<br>(b) The first workspace is created with the organisation, before the first invitation, and B1 to B3 only edit it | (a), built with Phase 4's invitations |
| P183 | **The contract's additions where no source decides** (all marked `inferred` in the contract): `account_exists` in the invitation preview (A2 needs it; 07b's preview function does not list it); B5 and B7 keep `partial` (the parts not read) instead of a `checked_at` per part; a skipped step is kept in `core.workspace.settings`; a `schedule.changed` event comes with J12; the preview is the one call the forwarder lets through without a session (ADR 0005), 10 a minute; fixture times and IDs | (a) Confirm them.<br>(b) Name the ones to change | (a) |
| P184 | **Names typed by an admin reach other people's mail** (organisation, operator, workspace and region names: M1, A2, the app). Today they may hold control or direction characters, links or addresses | (a) M6-Q7's rule for them too: no control or direction characters, no angle brackets, no address-like text or links; the API refuses with 422 on the field.<br>(b) Leave it to the templates' escaping | (a), in the contract and the API (Phase 4), with B2's and B3's checks |
| P185 | **P47's pattern allows "a..b" and reserved names** ("postmaster", "abuse", "admin", "no-reply") | (a) Refuse both: no two dots or hyphens in a row, and a reserved list in the API.<br>(b) Leave the pattern | (a) |
| P186 | **Choices where the specs of A2 to B7 and O12 are silent** (the list is in the batch report §3): the failure line of A2's sign-out, B6's "Expired {date}", O12's roles offered by every chosen workspace, the reason line of a step held back, the parts shown when a read is partial, and others | (a) Confirm them.<br>(b) Name the ones to change | (a) |
| P187 | **The web app's modules are marked as having no side effects** (`"sideEffects"` in `apps/web/package.json`, CSS and the Zod setup excepted). A server component that imports a feature's one entry made every page load all the client parts that entry exports, drawn or not: B1 to B7's loading parts reached every framed page, and 26 stubs went over 300 KB. With the mark, the bundler drops what a page does not use: the stubs fall from about 301.5 to 290 to 292 KB, D1 from 310.6 to 297.9 | (a) Keep it; a module that must run for its effect is named in the list.<br>(b) Give each feature a second entry for its pages instead (a boundary rule change) | (a) |
| P188 | **The signed-out sign-in pages stay over 300 KB.** With P187, `/sign-in` is at 304.1 and `/forgot-password` at 303.3 (3.1a: 295.2). Of the rest, this batch adds about 2 KB (the unsaved-changes guard, the drafts, the session warning); the icon tables (6.8), the navigation config (4.6) and the shared error and not-found parts (2.8) are older | (a) Allow 305 KB for the signed-out `(auth)` pages until Phase 4's signed-in measure (B63), and split the icon tables per page in 3.3 (backlog B73).<br>(b) Move the guard and the session warning out of the `(auth)` pages now (about 2 KB, still over) and split the icon tables before approval | (a) |

## 13. Batch 3.3

Raised while the analysis flow was built ([ADR 0019](adr/0019-batch-3-3-analysis-flow.md)). The user approved batch 3.3, ADR 0019 and P189 to P207 as recommended on 26 Nov 2026. P196, P200, P201 and P206 are small changes for batch 3.4's first fixes; P191, P193, P194 and P207 come with the API; the others confirm what is built.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P189 | **"Not sure yet" in O8.** O8 §6 sends `rejected` with no right cause; ADR 0010 says "not sure" is not a rejection, and the contract has the verdict `not_sure` | (a) Send `not_sure`.<br>(b) Send `rejected` with no right cause, as O8 §6 says | (a), **approved on 26 Nov 2026** |
| P190 | **Cancel and retry carry no If-Match.** A run's version moves with every step, so an If-Match would fail at every step change | (a) Guard them by the run's state: 409 when it already ended, or when no step failed.<br>(b) If-Match with 412, and the web reads again | (a), **approved on 26 Nov 2026** |
| P191 | **`GET …/load-days` overlaps `GET …/loads`**, which is already one row per day | (a) Keep both now; settle it when the API is built.<br>(b) Point D1 at `/load-days` and let `/loads` list per-file loads: a breaking change | (a), **approved on 26 Nov 2026** |
| P192 | **D7's issues of one signature** | (a) A sub-path, `…/fault-signatures/{signatureId}/issues`, since the issues page is per day and run.<br>(b) `…/issues?signature_id=` | (a), **approved on 26 Nov 2026** |
| P193 | **07b adds a `kind` (day or scoped) to `analysis.run`, which already has `kind`** (daily, ad hoc, verification) | (a) Name the new column `grain`; the contract leaves it out until the API needs it.<br>(b) Rename the old one | (a), **approved on 26 Nov 2026** |
| P194 | **Links that need `loads.read` or `sources.read` have no reason from the API** (writes carry `withheld_actions`, links do not) | (a) The web shows its own line for those, from the capability it lacks.<br>(b) Add a withheld list to each read | (a), **approved on 26 Nov 2026** |
| P195 | **What a part says when its code fails to load (B69).** No spec gives the copy | (a) A toast in the feature's words: "Couldn't open the menu. Try again." for the frame's menus, "Couldn't open the form. Try again." for O7, "Couldn't open the editor. Try again." for D4's and F5's editors; the part closes and the next press asks again. A8 or A9 in place shows "Couldn't check your access" with Retry.<br>(b) An error in the part's place | (a), **approved on 26 Nov 2026** |
| P196 | **E5's "Open data health", "Open file formats and mapping" and "Start a new analysis" for someone without the capability.** E5 §7 wants them disabled with a reason; the run names no roles for them (P194) | (a) Show them disabled with the web's own reason from the missing capability, as P194 (a) says.<br>(b) Hide them, as built | (a), **approved on 26 Nov 2026**; a small change after approval |
| P197 | **E2 opened from E4 cannot name the cells left out:** `exclude` in the address carries compact keys, not names | (a) Show the count only ("2 cells left out"), as built.<br>(b) E4 passes the names too | (a), **approved on 26 Nov 2026** |
| P198 | **The kit's Select has no option groups.** E2's group list (by kind) and O8's "Another cause" (by family) want them | (a) Sorted flat lists now ("Family · name"), as built; an additive `groups` prop on Select later.<br>(b) Add the prop in this batch | (a), **approved on 26 Nov 2026** |
| P199 | **E3's 200 px status column has no token** | (a) A subgrid auto column that aligns the rows, as built.<br>(b) Add a size token | (a), **approved on 26 Nov 2026** |
| P200 | **Where E2 lands after starting several runs.** The brief said E1 at `?state=running`; E2's spec says `?trigger=manual` | (a) Follow the spec: `?trigger=manual`.<br>(b) Keep `?state=running`, as built | (a), **approved on 26 Nov 2026**; a one-line change after approval |
| P201 | **D4 opens O5 by replacing the address's history entry;** O5's spec wants one entry per opening, so Back closes it | (a) Push one entry per opening on D4, E6 and F5.<br>(b) Keep replace | (a), **approved on 26 Nov 2026** |
| P202 | **E4's rejected rows when more than one file failed.** The spec gives no way to switch between files | (a) Show the first file with rejected rows now, and add a file switch when a load with two failed files exists.<br>(b) Add the switch now | (a), **approved on 26 Nov 2026** |
| P203 | **D1's PDF button.** O9's spec names G2 and E6 as its openers; D1's button downloads at once | (a) Keep D1 downloading at once, as built.<br>(b) Open O9 from D1 too | (a), **approved on 26 Nov 2026** |
| P204 | **O9's "too large" state.** The spec does not say whether the primary button is disabled | (a) Leave it enabled, so the person can try a lighter format, as built.<br>(b) Disable it until the format changes | (a), **approved on 26 Nov 2026** |
| P205 | **D7's family filter is a set of pressed buttons**, the kit's SegmentedControl; D7 §8 calls it a radio group | (a) Keep the kit's SegmentedControl, as built, and say so in D7's spec.<br>(b) Give the kit a radio-group variant | (a), **approved on 26 Nov 2026** |
| P206 | **O8's "Only one cause" state** (only "Not sure yet" to choose) cannot be reached from the scenario switcher; its test stubs the service | (a) Add a worklist variant for it in batch 3.4's first fixes.<br>(b) Leave it tested by the stub only | (a), **approved on 26 Nov 2026** |
| P207 | **Does a report download write an audit event?** The contract says none, left to the security review, which recommends one: workspace data leaves the system, as with F6's export (P68) | (a) Write `report.downloaded` (workspace, report, format, user) when the API is built.<br>(b) No event | (a), **approved on 26 Nov 2026** |

## 14. Batch 3.4

Raised while the email agent was built ([ADR 0020](adr/0020-batch-3-4-email-agent.md)). The user approved batch 3.4, ADR 0020 and P208 to P228 as recommended on 27 Nov 2026. P222 is built; P218, P219, P220, P226 and P227's contract part come with the API; P227's web part is a small change for 3.5; the others confirm what is built.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P208 | **What F4's job names as its target.** ADR 0010 F4-Q3 says a kind and an ID; F4 §6 says a navigation ID, as E7 has | (a) A kind and an ID, since the ADR outranks the spec; the web builds the link.<br>(b) A navigation ID | (a), **approved on 27 Nov 2026** |
| P209 | **F6's reply kinds** | (a) Keep F5's `reply`, `complaint_reply`, `external_reply`.<br>(b) F6's `routine_internal`, `complaint`, `external` | (a), **approved on 27 Nov 2026** |
| P210 | **A held email's body on F3** | (a) Null while held, so the masked text is read only on F7 (P66).<br>(b) The masked text for people who may release it | (a), **approved on 27 Nov 2026** |
| P211 | **Releasing an email with an infected attachment** | (a) 409 `/problems/quarantine-infected`, with `release` withheld.<br>(b) 422 | (a), **approved on 27 Nov 2026** |
| P212 | **F3's "Run again"** | (a) Each attempt is a new run; the 202 gives `run_id` and `attempt`.<br>(b) The same run ID is reused | (a), **approved on 27 Nov 2026** |
| P213 | **F7's delete takes an `Idempotency-Key`**, though the source names keys for POSTs only | (a) Keep the key, so a retried delete is safe.<br>(b) No key | (a), **approved on 27 Nov 2026** |
| P214 | **F4's summary counts** | (a) Count the whole queue, whatever the filter shows, as built.<br>(b) Count only what the filter shows | (a), **approved on 27 Nov 2026** |
| P215 | **F4's Retry for the default switcher role.** The manager preset cannot retry, so a default view shows Retry disabled with the view-only banner | (a) Keep it: it is what a manager sees; the tests use the engineer.<br>(b) Default the email agent's pages to an engineer | (a), **approved on 27 Nov 2026** |
| P216 | **A link to a page the person cannot open** (F4's job label, F2's subject) | (a) Keep the link; the page shows A8 in place, as built.<br>(b) Draw it disabled with the reason | (a), **approved on 27 Nov 2026** |
| P217 | **F1's two reads share one switcher source** (`emailAgent`), so one variant applies at a time and its error scenario fails both | (a) Keep one source now; split it if a test needs both at once.<br>(b) Split it now | (a), **approved on 27 Nov 2026** |
| P218 | **Who counts as the care agent on F6.** No marker that names the care agent without a role exists, so the mock and page treat a member without `agent_runs.read` as the care agent (complaint replies only, no kind chips) | (a) Keep the capability test now; add a marker to `/me` in the contract when the API is built.<br>(b) Add the marker now | (a), **approved on 27 Nov 2026** |
| P219 | **The replies export writes an audit event** (`replies.exported`), as P207 asks for report downloads | (a) Yes, with the API; the mock writes none.<br>(b) No event | (a), **approved on 27 Nov 2026** |
| P220 | **A live event for quarantine** (F7-Q7). Without one, F1's held count and F7's list do not follow a release or delete made elsewhere | (a) Add `quarantine.changed` to the contract's live events with the API; the mock refreshes on its own writes and on `reset` meanwhile.<br>(b) No event | (a), **approved on 27 Nov 2026** |
| P221 | **Where F8 saves a complaint's draft.** F5's replies mock knows three replies only | (a) `complaintsService.saveDraft`: the mock edits its own state, the http twin calls F5's `PATCH …/replies/{replyId}` and reads the complaint again, as built.<br>(b) Add the complaint's reply to F5's mock and use F5's method | (a), **approved on 27 Nov 2026** |
| P222 | **A complaint sent for approval raises `approval.requested`, which E7's mock does not read** | (a) E7's mock adds the item when the event arrives, in this batch's integration.<br>(b) Leave E7's mock as it is | (a), **approved on 27 Nov 2026** |
| P223 | **F8's not-found and no-access pages** use the shared A9 and A8 in place (B70), not F8's own not-found copy | (a) Keep the shared pages, as every other screen has them.<br>(b) F8's own copy | (a), **approved on 27 Nov 2026** |
| P224 | **Where O6's code lives.** O6 §1 puts it in `features/approvals`; it is built in `components/overlays` (the dialog) and `lib/approvals` (the read, the flow), since F5, F3 and E7 all open it and a feature may not import another's parts | (a) Keep it shared, as built, and correct O6's spec.<br>(b) Move it to `features/approvals` and export it from its entry | (a), **approved on 27 Nov 2026** |
| P225 | **`SafeEmailBody` gains `tabbable`** (default true); O6 sets it false, since a focus trap cannot move through a sandboxed frame | (a) Keep the prop, as built.<br>(b) No prop; O6 shows the message without its frame | (a), **approved on 27 Nov 2026** |
| P226 | **O6 cannot show everything that is sent** (security W2): the sanitiser turns links into plain text, so the approver never sees a link's target, and the text alternative is sent but not shown | (a) The API refuses an external reply whose links point outside the workspace's allowlist; O6 lists each link's address under the message, and the text part is built from the HTML, never written apart.<br>(b) O6 shows the HTML with live link targets | (a), **approved on 27 Nov 2026**, with the API |
| P227 | **What "Allow sender" adds** (security W3) | (a) Only the exact authenticated From address, never a domain; withheld, with its reason, on an email that failed authentication; confirmed through O13; the toast names the pattern added.<br>(b) An address or a domain, on one press, as F7 §7 says | (a), **approved on 27 Nov 2026**; the toast is fixed in this batch, the rest is a contract and F7 change on approval |
| P228 | **`lib/external-sends` blocks every live external send** (security N5); its comment says "until batch 3.4" | (a) Keep the block until V1's `external_sends` flag, which the API checks, and update the comment.<br>(b) Lift it now behind the flag | (a), **approved on 27 Nov 2026** |

## 15. Batch 3.5

Raised while reports were built ([ADR 0021](adr/0021-batch-3-5-reports.md)). The user approved all six as recommended on 27 Nov 2026.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P229 | **A sheet page's items are `data`**, as on every other page; G2 §6 says `rows` and `notes` | (a) Keep `data`.<br>(b) G2's names | (a), **approved on 27 Nov 2026** |
| P230 | **The report's `logo_url` points to a logo path the contract lacks** | (a) Add the path with the branding settings (J-branding).<br>(b) Add it now | (a), **approved on 27 Nov 2026** |
| P231 | **V1 adds `compliance_pack` and `verification` to the report kinds**, an enum the web reads | (a) Record it as a planned contract change for V1.<br>(b) Add them now | (a), **approved on 27 Nov 2026** |
| P232 | **G2's Approve and Reject** (G2-Q1). No shared decision service is exported from `approvals` | (a) G2 shows "Open approvals" now, as built; the decision comes with a shared service.<br>(b) Build the shared service in 3.6 and add the buttons | (a), **approved on 27 Nov 2026**; (b) when 3.6 needs it |
| P233 | **O10 reads groups and KPIs through its own `catalogue-service`**, because `analyses` does not export E2's reads | (a) Move both reads to one shared place (`lib/reference`, contract 0010 R2) in a later batch.<br>(b) Keep both copies | (a), **approved on 27 Nov 2026** |
| P234 | **G1's fixtures hold 76 reports**, while G1 §6 says 75 (the daily range gives 62 dailies) | (a) Keep 76 and correct G1 §6.<br>(b) Drop one | (a), **approved on 27 Nov 2026**; G1 §6 corrected |

## 16. Batch 3.6

Raised while workspaces, account and administration were built ([ADR 0022](adr/0022-batch-3-6-administration.md)). The user approved all eight as recommended on 27 Nov 2026. The builders' and contract keepers' smaller choices are in `reviews/3.6/notes.md` and `reviews/3.6/contract.md`.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P235 | **The contract's proposed choices**, made where the specs were silent: parts A (7), B (12) and C (16) in `reviews/3.6/contract.md`, such as `If-Match` on PATCH `/v1/me`, J2's PUT with no `If-Match`, the logo upload answering 200, and a withdrawn list change closing its approval as `expired` | (a) Approve them as recorded.<br>(b) Go through them one by one | (a), **approved on 27 Nov 2026** |
| P236 | **Attachment sizes:** J10 counts decimal MB, E3 counts binary | (a) Decimal everywhere, as J10's spec says; E3's labels change in a later batch.<br>(b) Binary everywhere | (a), **approved on 27 Nov 2026** |
| P237 | **J11's and J14's new row fields are optional** in the contract, though the server always sends them; making them required changes O10's and F3's fixtures and schemas (four files) | (a) Make them required in the next batch that touches reports or the email agent.<br>(b) Leave them optional | (a), **approved on 27 Nov 2026** |
| P238 | **Copy the builders wrote where the sources give none:** J7 (five lines, such as "Couldn't resume the mailbox"), J10's fresh-check banner, J11 ("No change approved yet", "The address is wrong"), J14 (the hash copy buttons, "Only the chosen person or run"), J8 (two lines), J20 (one), J6's withheld reasons as stand-ins for API text | (a) Keep them; the copy check passes on all of them.<br>(b) Rewrite them first | (a), **approved on 27 Nov 2026** |
| P239 | **Two files left unused** by moves: `features/reports/components/report-brand-head.tsx` (moved to `components/ui`) and `features/admin/components/support-mfa-banner.tsx` (replaced by the shared banner) | (a) Delete both.<br>(b) Keep them | (a), **approved on 27 Nov 2026** |
| P240 | **J4 lets all eight roles read the roles page** (07b §4, P76), while J4's fixture list gave `roles.read` to the organisation admin only | (a) All eight roles, as built.<br>(b) Organisation admins only | (a), **approved on 27 Nov 2026** |
| P241 | **In the mock, no route serves the logo path,** so J20's preview and G2's head show the name without the logo | (a) Accept for the mock; the API serves it in Phase 4.<br>(b) Add a mock image route now | (a), **approved on 27 Nov 2026** |
| P242 | **The fresh-check rule is applied to I1 and I2,** whose specs were silent (security review S1, S3); ADR 0010 requires it | (a) Keep it, and note it in I1's and I2's specs.<br>(b) Record an exemption | (a), **approved on 27 Nov 2026** |

## 17. Step 3.6a · The CellScribe redesign

Raised by the user's instruction of 27 Nov 2026 to give every screen the look of `docs/design/redesign/home-reference.webp` ([ADR 0023](adr/0023-redesign-network-globe.md)). P243 is the user's own decision; the user approved P244 to P249 as recommended on 27 Nov 2026.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P243 | **Midnight takes the redesign reference's look on every screen**, above the export in `reference/` for appearance; the specs keep layout, content and behaviour; Daylight is unchanged | Given by the user | **Given by the user on 27 Nov 2026** |
| P244 | **How the globe moves:** one canvas for the turn, links and hubs; CSS and SVG for the halo, orbits, signals, pulses, particles and the rail's ribbon | (a) As built: a true turn at up to 30 frames a second, only while visible, one still frame under reduced motion.<br>(b) SVG only, with a faked turn (moving meridians over still land) | (a), **approved on 27 Nov 2026** |
| P245 | **The export's ground image and its pulse are unused** (`components/media/ground-pulse.tsx`, `ground-dots.ts`, `assets/ground-app.jpg`, the `ground-image` utility) | (a) Delete them.<br>(b) Keep them as a fallback ground | (a), **approved on 27 Nov 2026**; the image stays while the dev gallery's Colour board draws it |
| P246 | **The Home greeting is 28 px**, as the reference measures, where the user's type table says 20 to 24 | (a) 28, matching the reference.<br>(b) 24 | (a), **approved on 27 Nov 2026** |
| P247 | **The reference's KPI change badges** (+0.3 %, -1.2 %) are not in the card's data | (a) Leave them out; the card's start edge shows its severity instead.<br>(b) Add a day-on-day change, with each KPI's direction from the contract, in a later batch | (a) now, (b) as backlog B85, **approved on 27 Nov 2026** |
| P248 | **The top bar stays 64 high** (settled in Phase 1); in the reference it measures about 80, so its controls sit 9 px higher than the reference's | (a) Keep 64.<br>(b) Make it 80 on screens | (a), **approved on 27 Nov 2026** |
| P249 | **The reference's "Development" pill, the decorative bars in the load card and the "Field visits" and "Manager" rail items** | (a) Not copied: the pill is the dev toolbar's, the bars carry no data, and the two rail items show for roles that have them, as before.<br>(b) Copy them | (a), **approved on 27 Nov 2026** |

## 18. Batch 3.7

Raised while the ten emails were built ([ADR 0024](adr/0024-batch-3-7-emails.md)). The user approved all six as recommended on 27 Nov 2026. The builders' smaller choices are in `reviews/3.7/notes.md`.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P250 | **A notice always writes its word,** as 05c §3 says ("Warning: Partial data. …"), while M4's and M5's specs show "**Partial data.** …" | (a) Keep the word, as the frame says; correct M4 and M5.<br>(b) Drop the word in those two | (a), **approved on 27 Nov 2026** |
| P251 | **File layout:** fixtures are `fixtures/<email>.ts` (the brief), not the specs' `<email>.fixtures.ts`; M9's digest is a variant inside `quarantine-notice.tsx`, not a separate `quarantine-digest.tsx` | (a) As built; correct the specs.<br>(b) Rename and split | (a), **approved on 27 Nov 2026** |
| P252 | **Copy the builders wrote where the specs give none:** M4's preheaders for "too large" and "partial week" and its weekly, monthly and partial-day counts; M8's reminder copy for types other than notes and the V1 why words; M6's example letter and report values | (a) Keep it; the copy check passes.<br>(b) Rewrite first | (a), **approved on 27 Nov 2026** |
| P253 | **jsdom's types:** a small hand-written type file (`test/kit/jsdom.d.ts`) stands in, since jsdom ships none | (a) Keep the file.<br>(b) Install `@types/jsdom` | (a), **approved on 27 Nov 2026** |
| P254 | **CellScribe's own logo in M1 to M3 and M10's licence alert** is `cid:cellscribe-logo` (inferred; 05c names only the operator's), and no PNG of it exists yet | (a) The API attaches a 30 px PNG of the logo in Phase 4 (backlog B86).<br>(b) Show the wordmark as text only | (a), **approved on 27 Nov 2026** |
| P255 | **esbuild's build script is declined** in `pnpm-workspace.yaml`, as two others are; React Email pulls esbuild in, and its binary comes as an optional package | (a) Keep it declined.<br>(b) Allow it | (a), **approved on 27 Nov 2026** |

## 19. B83 · New baselines after the redesign

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P256 | **How Daylight is checked after the redesign.** The redesign (ADR 0023) kept Daylight's colours but changed the frame and kit for both themes, so all 13 Daylight captures differ from the export by 3.7 % to 37 % | (a) New Daylight baselines from the built screens, as for Midnight.<br>(b) Restore the export's layout for Daylight.<br>(c) Look first | (a), **chosen by the user on 27 Nov 2026** |

## 20. Step 3.6c · Application-wide consistency

Raised by the user's instructions of 28 Nov 2026 to bring every page to the redesigned Home's look ([audit](reviews/3.6c/audit.md)). P257 and P258 are the user's own corrections; P259 waits for approval.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P257 | **List filters are labelled dropdowns, never rows of chips or segments.** E1, E6's ranked issues, D7, E7's types, F4, the processing queue, G1, J13, J14 and the column mapping move to the kit's `FilterSelect` (one choice) and `FilterMultiSelect` (several), as F2 already was. Tabs that switch views, form choices and chart range switches stay as they are; the specs' "chips" for these filters read as dropdowns | Given by the user | **Given by the user on 28 Nov 2026** |
| P258 | **The turning globe shows in Daylight too,** in soft mint (per-theme globe tokens), over the theme's own fill; only "Solid surfaces" and reduced transparency hide it. Daylight's cards stay solid | Given by the user | **Given by the user on 28 Nov 2026** |
| P259 | **The two stat-card files left unused** by the kit's `StatCard`: `features/analyses/components/stat-card.tsx` and `features/reports/components/report-stat-card.tsx` | (a) Delete both.<br>(b) Keep them | Proposed: (a) |

## 21. Batch 3.8 · V1 screens behind flags

Raised while the 23 V1 pieces were built ([ADR 0025](adr/0025-batch-3-8-v1-screens.md)). P260 is the user's choice; P261 to P269 were accepted on recommendation with "go" on 7 Dec 2026. The builders' smaller choices are in `reviews/3.8/notes.md`, the contract's in `reviews/3.8/contract.md`.

| ID | Decision | Options | Approved |
| --- | --- | --- | --- |
| P260 | **The root contract file `openapi/cellscribe.yaml` is exempt from the file size rule,** and no other file | Given by the user | **Chosen by the user on 27 Nov 2026** |
| P261 | **How the JavaScript budget is met.** The globe, and D6's filter chips, now load about 2 s after the page. The gate then no longer counts them; people still download them | (a) Keep both deferred.<br>(b) Keep the globe deferred; load D6's chips on first use, which is a real saving.<br>(c) Load both at once and raise the limits | (a) now, (b) in a later batch, **accepted with "go" on 7 Dec 2026** |
| P262 | **Sign-in's budget** (305 KB signed out) | (a) Trim the page to fit.<br>(b) Raise the limit to 306 | (a), **accepted with "go" on 7 Dec 2026** |
| P263 | **Fresh two-step check on J15** for creating a key and connecting an integration (security review S3). J16, J18 and J19 stay as they were | (a) Keep it, as built.<br>(b) J5 only | (a), **accepted with "go" on 7 Dec 2026** |
| P264 | **J19 and a licence older than the one in force** (S9). The contract has the refusal; the web's mock entry waits | (a) Refuse it.<br>(b) Allow it after a confirmation | (a), **accepted with "go" on 7 Dec 2026** |
| P265 | **Readability changes to the redesign's look:** a scrim behind headers and filters, stronger disabled text in both themes, a lighter Critical pill tint in Midnight (it was 4.35:1) | (a) Keep them.<br>(b) Keep the redesign's values | (a), **accepted with "go" on 7 Dec 2026** |
| P266 | **Filter rows:** every control 40 high on one line; the day filter was 32 | (a) Keep.<br>(b) 32 for the day filter | (a), **accepted with "go" on 7 Dec 2026** |
| P267 | **`compliance_pack` in the report kinds** (P231) would change G1 too, so the contract does not have it yet | (a) Add it with G1's filter in a later batch.<br>(b) Keep packs out of G1's list | (a), **accepted with "go" on 7 Dec 2026** |
| P268 | **Kit additions:** `FilterBar` and `FilterSlot`, `MapPanel`, chart markers (D8 §5), an optional action on `NotEnoughData` | (a) Keep them.<br>(b) Look first | (a), **accepted with "go" on 7 Dec 2026** |
| P269 | **The contract's proposed choices and the copy the builders wrote** where the specs give none | (a) Keep them; the copy check passes.<br>(b) Go through them first | (a), **accepted with "go" on 7 Dec 2026** |
