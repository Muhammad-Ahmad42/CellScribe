# Batch 3.7 · the lead's notes

Collected while the batch is built, for the report.

## Before the build

- The user approved the install on 27 Nov 2026: `react-email` 6.11.16 and `@react-email/ui` 6.11.16 (not 6.11.17, published the day before); the rest was already in the store. pnpm stopped on esbuild's build script; `pnpm-workspace.yaml` now declines it, as it declines two others (esbuild ships its binary as an optional package).
- The redesign (ADR 0023) changes Midnight only; emails are light only and use Daylight's values, unchanged. The type scale is shared, so emails take the new 24 and 17.

## Frame and M1 (W75)

- 35 tests pass; the copy check is clean. The test kit: `describeEmail(name, template, fixtures, { workspaceId })`, or `{ workspaceLinks: false }` for M1 to M3. Each variant gets snapshots, the 90 KB limit, the link check, `cid:`-only images, axe in jsdom, and the text part's heading and facts.
- Open:
  1. The CellScribe header uses `cid:cellscribe-logo` (inferred; 05c names only `cid:operator-logo`); the PNG itself is not made yet.
  2. No system-only font stack in the tokens, so `font-sans` (Inter first, then system fonts).
  3. axe runs with colour contrast off (jsdom has no layout); contrast rests on the tokens and the hand check (B30).
  4. `test/kit/jsdom.d.ts` is a small hand-written type file, since jsdom ships none; `@types/jsdom` would replace it (an install).
  5. React Email's `Hr` adds a fixed `#eaeaea`; hairlines are token borders instead. Builders avoid `Hr`.
  6. The thread footer's text trims the signature delimiter to "--" without its space; M6 and M7 may build their text part themselves.
  7. Fixture files are `fixtures/<email>.ts`, as the brief says, not the specs' `<email>.fixtures.ts`.

## M2, M3 (W76)

- 35 tests pass across the two files (8 snapshots); copy matches §8 word for word; the copy check is clean.
- Open:
  1. Two fixtures each, `default` and `expiredLink`, as §6 lists; "sent again" is the same template with a new link.
  2. Not tested: M2 and A3 promising the same lifetime, and M3, A4 and A5 doing the same (criterion 5 of each); they need the web app's values.
  3. One early Bash call used `cd && cat` (reads only).

## M5, M10 (W78)

- 106 tests pass in the two files. M5: 6 fixtures (below, above, partial, worklistV1, noLogo, notMember); its default text part matches the spec up to the footer. M10: all 6 kinds, 10 fixtures; the licence alert uses the `cellscribe` header, "Organisation:", "Dates in UTC" and no preferences line; `report_late`'s text part matches exactly. Each kind's content is in `src/service-alert-parts.ts`.
- **For the lead, shared parts (after every builder is done):**
  1. `EmailFooter` has no place for M5's not-a-member line ("To stop these emails…"); it is joined onto the "Replies…" line.
  2. `src/plain-text.ts` renders the preferences link as "Notification preferences https://…"; M5's spec wants "Notification preferences: https://…". Every email with that link is affected.
  3. `FactTable` has no place for M10's "And 209 more rows"; it is rendered under the table, leaving a blank line after the facts in the text part.
- Open:
  1. M5's partial notice reads "Warning: Partial data. …", as M4 does; the spec writes "**Partial data.** …".
  2. The field app link `/w/{ws}/field/sync` is a placeholder (M10-Q7).

## M4 (W77)

- All 15 spec variants; 134 tests pass with M1's, including an exact match of the daily text part.
- Changed a shared file: `src/plain-text.ts` gained a `rankedList` formatter for `ol` (only `EmailIssueList` uses `ol`). html-to-text takes no descendant selectors such as `li p`.
- Open:
  1. `EmailIssueList` takes the title as a string, so the severity word shows as a word, without its status colour.
  2. `EmailNotice` always writes "{word}:" ("Warning: Partial data. …"); 05c §3 says the word is always written, while M4's and M5's specs show "**Partial data.** …". 05c, the frame, is followed.
  3. Copy by the builder: the preheaders for "too large" and "partial week", the weekly, monthly and partial-day counts, and a "Call drop rate 2.4% vs 0.9%" row for "not enough data".

## M8, M9 (W80)

- 142 tests pass across the two files; the typecheck is clean after narrowing the M9 fixtures' `notice()` helper.
- M9 shows no held subject at all, masked or not: M9-Q1 and P113 say it is never shown. The lead's brief had said to show the masked subject; the spec wins.
- M9's digest is a variant inside `quarantine-notice.tsx` (the brief), not a separate `quarantine-digest.tsx` (spec §5).
- Open:
  1. `DigestList` has no grey detail line, so M8's digest items show "Number check" and "Waiting since" as fact rows; `FactTable` values are one line, so M9's reasons join with " · ".
  2. Copy by the builder: the reminder copy for types other than notes, the V1 and V2 why words; the complaint fixture's care agent "Sam Example" comes from the web fixture.

## Shared-part fixes for the lead (after M6 and M7)

- The preferences link's text part: "Notification preferences: https://…" with the colon (M5's spec; every email).
- `EmailFooter`: a line that replaces the preferences line for a non-member ("To stop these emails, ask a workspace admin…"), for M4 and M5.
- `FactTable`: an optional line under the rows, for M10's "And 209 more rows", without a blank line in the text part.

## M6, M7 (W79)

- 93 tests pass. The thread form: the "-- " delimiter keeps its space in both parts; the text part starts with the reply's own words; `.unsafeDraft` shows `<script>`, `<b>` and `<img>` as escaped text in HTML and as literal text in plain text; outside URLs and link blocks from the draft are stripped. The V1 external reply has no link and no signature.
- P108's chart is kept in M6 as an inline `cid:` image with full alt text and a "Chart:" caption, drawn inside `agent-reply.tsx` (no shared `InlineChart`).
- Shared changes: `EmailTemplate` gained an optional `text(props)`, so M6 and M7 build their own text part; the test kit gained a `thread: true` link rule (thread emails may have no link and have no h1).
- Open:
  1. `ReplyBlocks` has no ordered list (M6 draws its top issues itself) and no line break (the draft sits in a `whitespace-pre-line` section).
  2. Mail headers (In-Reply-To, References, Auto-Submitted) and recipient rules belong to the API; not tested here.
  3. V1's "Worklist:" link label is not built.
  4. Fixture values made up, to confirm: the Hill Park letter text, the daily report's Excel name and size, `.twoTypes`'s received time.

## Shared-part fixes, done by the lead

- `EmailFooter` takes `stopLine`, shown in place of the preferences line for a non-member; M4 and M5 use it (M4 had it above the footer, M5 joined it to the "Replies…" line).
- The text part writes the preferences link as "Notification preferences: https://…" without the sentence's full stop, as the specs give it; M4's test now expects that.
- `FactTable` takes `moreLine`, shown under the rows before the zone line; M10 uses it, with no blank line in the text part.
- After the fixes: the typecheck passes; 510 tests pass across the 10 files; 88 snapshots refreshed.

## The lead's design look (React Email's preview, port 3900)

- All ten emails show in the preview's list (`pnpm --filter @cellscribe/emails run dev`).
- Looked at M4, M5, M6 and M9 at desktop width and M5 at the preview's phone width (375): the header and hairline, the heading, the facts with end-aligned numbers, the zone line, the button with its copyable link, M6's plain thread form ending in its signature, and M9's facts all follow 05c.
- Fixed: under 480 the stacked fact values stayed end-aligned under start-aligned labels; they now start-align (`FactTable`, `max-narrow:text-start`). 58 snapshots refreshed; 510 tests pass.
- React Email's linter flags only the example links and `cid:operator-logo` as unreachable, as expected for example data; its compatibility check rates M5 "Great compatibility" for Gmail, Apple Mail, Outlook and Yahoo Mail.
- Found: the example workspace IDs differ across emails (M4 uses North region's, M5 `8d0c5f2a-…`, M6 `ws-north`). They only feed the link checks; one shared example ID is a later tidy-up.
- React Email's Tailwind writes `!important` inside its narrow-width media queries, in the compiled email only (needed to beat inline styles in mail clients); the source has no important modifier.

## The final round

- Emails: typecheck passes, 510 tests pass. Tokens: 12 tests pass. Web: typecheck and lint pass; 2893 of 2894 unit tests pass. Rule checks: 6253 files, 0 problems.
- The one failure, J21's "shows the data-health trend" (3.6), had failed in 3.6's stop checks too. The cause was not load: when the lazily loaded chart mounted, `use-drawn-width.ts` called `window.matchMedia`, which the jsdom tests leave defined but not a function, so the chart threw and the Data health card failed in place. Whether that happened before the test looked depended on timing. The hook now checks `typeof window.matchMedia !== "function"` (browsers unchanged). The admin tests then passed 4 runs of 4 (179 tests each); the chart tests pass (44).
